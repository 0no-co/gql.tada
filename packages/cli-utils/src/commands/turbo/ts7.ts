import * as fs from 'node:fs';
import * as path from 'node:path';
import { getSchemaNamesFromConfig } from '@gql.tada/internal';

import type { TS7ProjectParams } from '../shared/ts7';
import { withTS7Project } from '../shared/ts7';
import type { TurboSignal, GraphQLSourceFile } from './types';
import type { TurboParams } from './params';
import {
  computeSchemaFingerprints,
  getTypeOptionsFingerprint,
  getTadaOutputLocations,
  getTurboOutputPath,
  getTurboOutputPaths,
  DECLARATION_OVERRIDE,
} from './params';
import { readCachedTurboDocuments } from './cache';
import type { CacheParser, CachedTurboDocuments } from './cache';
import { createDocumentHasher } from './hash';
import type { ResolveImport, TurboContext, TurboFileResult } from './documents';
import { collectImports, collectTurboDocuments } from './documents';
import { shouldScanTurboFile } from './scan';

export type TS7TurboParams = TurboParams & TS7ProjectParams;

// `ModuleResolutionKind`s, which have the same values on TypeScript 5/6 and the TypeScript 7.1 API
const MODULE_RESOLUTION_NODE16 = 3;
const MODULE_RESOLUTION_NODENEXT = 99;

/** Builds the turbo cache on the TypeScript 7.1 API (`typescript@>=7.1` or tsrs).
 *
 * @remarks
 * TypeScript 7.1 can't add virtual files to a program. Instead, the gql.tada
 * output files (`tadaOutputLocation`), which documents' types depend on, are read
 * with a declaration disabling the cache appended to them, so documents' types are
 * inferred rather than read from the cache, wherever the cache is. The API is
 * synchronous and its project is disposed once it's done, so all files are
 * processed before any are reported.
 */
export async function* runTS7Turbo(params: TS7TurboParams): AsyncIterableIterator<TurboSignal> {
  const turboOutputPaths = getTurboOutputPaths(params.turboOutputPath).map((fileName) =>
    path.resolve(fileName)
  );

  const fileOverrides: Record<string, string> = {};
  for (const outputLocation of getTadaOutputLocations(params)) {
    let contents: string;
    try {
      contents = fs.readFileSync(outputLocation, 'utf8');
    } catch {
      continue;
    }
    fileOverrides[outputLocation] = `${contents}\n${DECLARATION_OVERRIDE}\n`;
  }
  // NOTE: Without an output file to augment, the cache is replaced where it's written to
  if (!Object.keys(fileOverrides).length) {
    for (const turboOutputPath of turboOutputPaths)
      if (fs.existsSync(turboOutputPath)) fileOverrides[turboOutputPath] = DECLARATION_OVERRIDE;
  }

  const { results, sources } = await withTS7Project(
    'Building the turbo cache',
    { ...params, fileOverrides },
    (project, graphqlsp) => {
      const { checker } = project;
      const resolveImport: ResolveImport = (_specifier, _fromPath, node) =>
        project.resolveModule(node, node.getSourceFile());
      const moduleResolution = project.compilerOptions.moduleResolution as number | undefined;
      const isNodeNext =
        moduleResolution === MODULE_RESOLUTION_NODE16 ||
        moduleResolution === MODULE_RESOLUTION_NODENEXT;

      // NOTE: The cache files may be overridden in the project, so they're parsed
      // from disk, separately
      const cacheParser: CacheParser = {
        ts: project.typescript,
        parseSourceFile: project.parseSourceFile,
      };
      const cachedDocumentsByPath = new Map<string, CachedTurboDocuments>();
      const getCachedDocuments = (schemaName: string | null): CachedTurboDocuments => {
        const turboOutputPath = getTurboOutputPath(params.turboOutputPath, schemaName);
        if (!turboOutputPath) return new Map();
        let cachedDocuments = cachedDocumentsByPath.get(turboOutputPath);
        if (!cachedDocuments) {
          cachedDocuments = readCachedTurboDocuments(turboOutputPath, cacheParser);
          cachedDocumentsByPath.set(turboOutputPath, cachedDocuments);
        }
        return cachedDocuments;
      };

      const sources = new Map<string, GraphQLSourceFile>();
      const ctx: TurboContext = {
        ts: project.typescript,
        info: project.host,
        graphqlsp,
        checker,
        schemaNames: getSchemaNamesFromConfig(params.pluginConfig),
        documentHasher: createDocumentHasher({
          ts: project.typescript,
          checker,
          schemaFingerprints: computeSchemaFingerprints(params),
          optionsFingerprint: getTypeOptionsFingerprint(project.compilerOptions, project.compiler),
        }),
        getCachedDocuments,
        getSourcePosition: project.getSourcePosition,
        resolveImport,
        onGraphQLSource(graphqlSourcePath, schemaName) {
          if (sources.has(graphqlSourcePath)) return;
          const graphqlSourceFile = project.getSourceFile(graphqlSourcePath);
          if (!graphqlSourceFile) return;
          sources.set(graphqlSourcePath, {
            absolutePath: graphqlSourcePath,
            imports: collectImports(
              {
                ts: project.typescript,
                pluginConfig: params.pluginConfig,
                resolveImport,
                rootPath: params.rootPath,
                turboOutputPath: getTurboOutputPath(params.turboOutputPath, schemaName),
                shouldTreatImportsAsNodeNext: isNodeNext,
              },
              graphqlSourceFile
            ),
          });
        },
      };

      const turboOutputPathSet = new Set(turboOutputPaths);
      const traces = new Map<string, string | undefined>();
      const results: TurboFileResult[] = [];
      // NOTE: Like on TypeScript 5/6, the cache is built from the configuration's root
      // files, sorted, since the order they're listed in may differ
      for (const fileName of [...project.rootFileNames].sort()) {
        if (!shouldScanTurboFile(fileName, turboOutputPathSet)) continue;
        const sourceFile = project.getSourceFile(fileName);
        if (sourceFile) results.push(collectTurboDocuments(ctx, sourceFile, traces));
      }
      return { results, sources };
    }
  );

  yield { kind: 'FILE_COUNT', fileCount: results.length };
  for (const result of results) yield { kind: 'FILE_TURBO', ...result };
  if (sources.size) yield { kind: 'GRAPHQL_SOURCES', sources: [...sources.values()] };
}
