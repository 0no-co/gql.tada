import * as path from 'node:path';
import type { GraphQLSchema } from 'graphql';
import { loadRef } from '@gql.tada/internal';

import type { TTY, ComposeInput } from '../../term';
import type { ProjectContext, WriteTarget } from '../shared';
import type { CompilerName } from '../shared';
import { loadProjects, writeOutput, detectCompiler, getContentMapperWarning } from '../shared';

import type { SchemaName, RawScanDocument, ScanSignal, ScanWarning } from './types';
import { runTS7Scan } from './ts7';
import { analyze } from './analyze';
import { renderJson } from './output/json';
import { renderGraph } from './output/graph';
import { renderTerminalReport } from './output/terminal';
import * as logger from './logger';

export type ScanFormat = 'json';

export interface ScanOptions {
  /** The `tsconfig.json` to use for configurations and the TypeScript program. */
  tsconfig: string | undefined;
  /** When `json`, write the JSON report; otherwise show the terminal report. */
  format: ScanFormat | undefined;
  /** When set, output the pure relationship graph (implies machine output). */
  graph: boolean;
  /** Where to write machine output to. Defaults to standard output. */
  output: string | undefined;
  /** Whether to fail with a non-zero exit code if any warnings are reported. */
  failOnWarn: boolean;
  /** Which TypeScript 7.1 API implementation to use when both are installed. */
  compiler?: CompilerName;
  /** Whether to run the project's content mappers, like `tsc --runExternalCode`. */
  runExternalCode?: boolean;
}

async function loadSchemas(project: ProjectContext): Promise<Map<SchemaName, GraphQLSchema>> {
  const ref = await loadRef(project.pluginConfig).load({ rootPath: project.projectPath });
  const schemas = new Map<SchemaName, GraphQLSchema>();
  if (ref.current) schemas.set(null, ref.current.schema);
  for (const name in ref.multi) {
    const result = ref.multi[name];
    if (result) schemas.set(name, result.schema);
  }
  return schemas;
}

export async function* run(tty: TTY, opts: ScanOptions): AsyncIterable<ComposeInput> {
  if (opts.format && opts.format !== 'json') {
    throw logger.errorMessage(
      `Unknown ${logger.code('--format')} '${opts.format}'.\n` +
        logger.hint(`The only supported format is ${logger.code('json')}.`)
    );
  }

  let projects: ProjectContext[];
  try {
    projects = await loadProjects(opts.tsconfig);
  } catch (error) {
    throw logger.externalError('Failed to load configuration.', error);
  }

  // Machine output goes to a single destination, so it can't span projects.
  if (projects.length > 1 && (opts.format || opts.graph)) {
    throw logger.errorMessage(
      'Machine output can only target a single project.\n' +
        logger.hint(`Run scan per-project with an explicit ${logger.code('--tsconfig')}.`)
    );
  }

  let totalWarnings = 0;
  for (const project of projects) {
    if (projects.length > 1) yield logger.projectHeader(project.label);
    totalWarnings += yield* runProject(tty, opts, project);
  }

  if (opts.failOnWarn && totalWarnings) {
    throw logger.warningSummary(totalWarnings);
  }
}

async function* runProject(
  tty: TTY,
  opts: ScanOptions,
  project: ProjectContext
): AsyncGenerator<ComposeInput, number> {
  // `--graph` implies machine output (the pure relationship graph).
  const machine = !!opts.format || opts.graph;
  // When machine output shares the (single) stdout stream, human chatter would
  // corrupt it — so suppress progress/warnings/summary in that case.
  const quiet = machine && !opts.output && !tty.pipeTo;

  let schemas: Map<SchemaName, GraphQLSchema>;
  try {
    schemas = await loadSchemas(project);
  } catch (error) {
    throw logger.externalError('Failed to load schema.', error);
  }

  const compiler = detectCompiler({
    rootPath: project.configResult.rootPath,
    tsconfigPath: project.configResult.tsconfigPath,
    compiler: opts.compiler,
  });

  let generator: AsyncIterable<ScanSignal>;
  if (compiler) {
    const contentMapperWarning = await getContentMapperWarning(
      project,
      compiler,
      opts.runExternalCode
    );
    if (contentMapperWarning && !quiet) yield logger.experimentMessage(contentMapperWarning);
    generator = runTS7Scan({
      tsconfigPath: project.configResult.tsconfigPath,
      compiler,
      runExternalCode: opts.runExternalCode,
      pluginConfig: project.pluginConfig,
    });
  } else {
    // NOTE: The thread loads the TypeScript compiler API, so it's only imported when it's used
    const { runScan } = await import('./thread');
    generator = runScan({
      rootPath: project.configResult.rootPath,
      tsconfigPath: project.configResult.tsconfigPath,
      configPath: project.configResult.configPath,
      pluginConfig: project.pluginConfig,
    });
  }

  const documents: RawScanDocument[] = [];
  const imports = new Map<string, string[]>();
  const warnings: ScanWarning[] = [];
  let totalFileCount = 0;
  let fileCount = 0;

  try {
    if (tty.isInteractive && !quiet) yield logger.runningScan();

    for await (const signal of generator) {
      if (signal.kind === 'EXTERNAL_WARNING') {
        if (!quiet) {
          yield logger.experimentMessage(
            `${logger.code('.vue')} and ${logger.code('.svelte')} file support is experimental.`
          );
        }
      } else if (signal.kind === 'FILE_COUNT') {
        totalFileCount = signal.fileCount;
      } else {
        fileCount++;
        documents.push(...signal.documents);
        if (signal.imports.length) imports.set(signal.filePath, signal.imports);
        if (signal.warnings.length) {
          warnings.push(...signal.warnings);
          if (!quiet) {
            let buffer = logger.warningFile(signal.filePath);
            for (const warning of signal.warnings) {
              buffer += logger.warningMessage(warning);
              logger.warningGithub(warning);
            }
            yield buffer + '\n';
          }
        }
      }

      if (tty.isInteractive && !quiet) yield logger.runningScan(fileCount, totalFileCount);
    }
  } catch (error) {
    throw logger.externalError('Could not scan files', error);
  }

  // Both outputs render from the same analysis result (the rule datapoints, plus
  // the context's identities for resolving locators).
  const { context, rules } = analyze({ documents, schemas, imports, warnings });

  if (machine) {
    const label = opts.graph ? 'graph' : 'JSON report';
    const render = opts.graph ? renderGraph : renderJson;
    // Default to stdout; `--output` writes a file instead.
    const destination: WriteTarget = opts.output
      ? path.resolve(process.cwd(), opts.output)
      : (tty.pipeTo ?? process.stdout);
    try {
      await writeOutput(destination, render(context, rules));
    } catch (error) {
      throw logger.externalError(`Something went wrong while writing the ${label}`, error);
    }
    if (!quiet && typeof destination === 'string') {
      yield logger.wroteOutput(label, destination);
    }
  } else {
    // Bound item lines to the terminal width so they don't wrap; unbounded when
    // not writing to an interactive terminal.
    const width = tty.isInteractive ? tty.output.columns || 80 : undefined;
    yield renderTerminalReport(context, rules, width);
  }

  if (!quiet) {
    yield logger.summary({
      warnings: context.warnings.length,
      operations: context.operations.length,
      fragments: context.fragments.length,
      modules: context.modules.length,
    });
  }

  return context.warnings.length;
}
