import ts from 'typescript';
import * as path from 'node:path';

import type { GraphQLSPConfig } from '@gql.tada/internal';
import { loadRef } from '@gql.tada/internal';
import { getGraphQLDiagnostics } from '@0no-co/graphqlsp/api';

import { programFactory } from '../../ts';
import { expose } from '../../threads';

import type { Severity, DiagnosticMessage, DiagnosticSignal } from './types';

export interface DiagnosticsParams {
  rootPath: string;
  tsconfigPath?: string;
  configPath: string;
  pluginConfig: GraphQLSPConfig;
}

async function* _runDiagnostics(
  params: DiagnosticsParams
): AsyncIterableIterator<DiagnosticSignal> {
  const projectPath = path.dirname(params.configPath);
  const factory = programFactory(params);

  const externalFiles = factory.createExternalFiles();
  if (externalFiles.length) {
    yield { kind: 'EXTERNAL_WARNING' };
    await factory.addVirtualFiles(externalFiles);
  }

  const loadedRef = await loadRef(params.pluginConfig).load({ rootPath: projectPath });

  // TODO(@kitten): Align `SchemaRef` in `@0no-co/graphqlsp` back with `@gql.tada/internal`
  const schemaRef = {
    current: loadedRef.current,
    multi: loadedRef.multi,
    version: loadedRef.version,
    errors: {
      config: null,
      load: new Map<string | null, string>(),
      write: new Map<string, string>(),
    },
    outputLocations: new Map<string, number>(),
    sourceLocations: new Map<string | null, string>(),
    turboLocations: new Map<string | null, string>(),
    checkStale() {},
    ready: Promise.resolve(),
  };

  const container = factory.build();
  const pluginInfo = container.buildPluginInfo(params.pluginConfig);
  const sourceFiles = container.getSourceFiles();

  yield {
    kind: 'FILE_COUNT',
    fileCount: sourceFiles.length,
  };

  for (const sourceFile of sourceFiles) {
    const isVueOrSvelte =
      sourceFile.fileName.endsWith('.vue.ts') || sourceFile.fileName.endsWith('.svelte.ts');
    let filePath = sourceFile.fileName;
    pluginInfo.config = {
      ...pluginInfo.config,
      shouldCheckForColocatedFragments: isVueOrSvelte
        ? false
        : (pluginInfo.config.shouldCheckForColocatedFragments ?? false),
      trackFieldUsage: isVueOrSvelte ? false : (pluginInfo.config.trackFieldUsage ?? false),
    };
    const diagnostics = getGraphQLDiagnostics(filePath, schemaRef, pluginInfo);
    const messages: DiagnosticMessage[] = [];

    if (diagnostics && diagnostics.length) {
      for (const diagnostic of diagnostics) {
        if (
          !('messageText' in diagnostic) ||
          typeof diagnostic.messageText !== 'string' ||
          !diagnostic.file
        ) {
          continue;
        }
        let severity: Severity = 'info';
        if (diagnostic.category === ts.DiagnosticCategory.Error) {
          severity = 'error';
        } else if (diagnostic.category === ts.DiagnosticCategory.Warning) {
          severity = 'warn';
        }
        const span = { start: diagnostic.start || 1, length: diagnostic.length || 1 };
        const position = container.getSourcePosition(sourceFile, span);
        filePath = position.fileName;
        messages.push({
          severity,
          message: diagnostic.messageText,
          file: position.fileName,
          line: position.line,
          col: position.col,
          endLine: position.endLine,
          endColumn: position.endColumn,
        });
      }
    }

    yield {
      kind: 'FILE_DIAGNOSTICS',
      filePath,
      messages,
    };
  }
}

export const runDiagnostics = expose(_runDiagnostics);
