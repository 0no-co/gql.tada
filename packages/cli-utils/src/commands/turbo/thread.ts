import ts from 'typescript';
import v8 from 'node:v8';
import vm from 'node:vm';
import * as path from 'node:path';
import type { GraphQLSPConfig } from '@gql.tada/internal';

import { getSchemaNamesFromConfig } from '@gql.tada/internal';
import { findAllCallExpressions } from '@0no-co/graphqlsp/api';

import { programFactory } from '../../ts';
import { expose } from '../../threads';

import type { TurboSignal, GraphQLSourceFile, GraphQLSourceImport } from './types';
import type { TurboParams } from './params';
import {
  computeSchemaFingerprints,
  getTypeOptionsFingerprint,
  getTurboOutputPath,
  getTurboOutputPaths,
  DECLARATION_OVERRIDE,
} from './params';

export type { TurboParams };
export { computeSchemaFingerprints };
import { readCachedTurboDocuments } from './cache';
import type { CacheParser, CachedTurboDocuments } from './cache';
import { createDocumentHasher } from './hash';
import { collectImports, collectTurboDocuments } from './documents';
import type { TurboContext } from './documents';
import { shouldScanTurboFile } from './scan';

const HEAP_SOFT_LIMIT_RATIO = 0.6;
const HEAP_SOFT_LIMIT_BYTES = v8.getHeapStatistics().heap_size_limit * HEAP_SOFT_LIMIT_RATIO;
const TURBO_MAX_BATCH = 1_000;

interface ModuleResolver {
  host: ts.CompilerHost | undefined;
  resolutionCache: ts.ModuleResolutionCache | undefined;
}

function resolveModulePath(
  moduleName: string,
  containingFile: string,
  program: ts.Program,
  cache: ModuleResolver
): string | undefined {
  const compilerOptions = program.getCompilerOptions();
  const host = cache.host || (cache.host = ts.createCompilerHost(compilerOptions));
  const resolutionCache =
    cache.resolutionCache ||
    (cache.resolutionCache = ts.createModuleResolutionCache(
      host.getCurrentDirectory(),
      host.getCanonicalFileName.bind(host),
      compilerOptions
    ));

  const resolved = ts.resolveModuleName(
    moduleName,
    containingFile,
    compilerOptions,
    host,
    resolutionCache
  );

  return resolved.resolvedModule ? resolved.resolvedModule.resolvedFileName : undefined;
}

const cacheParser: CacheParser = {
  ts,
  parseSourceFile: (fileName, text) =>
    ts.createSourceFile(
      fileName,
      text,
      ts.ScriptTarget.Latest,
      /*setParentNodes*/ true,
      ts.ScriptKind.TS
    ),
};

export function collectImportsFromSourceFile(
  sourceFile: ts.SourceFile,
  pluginConfig: GraphQLSPConfig,
  _resolveModuleName: (importSpecifier: string, fromPath: string, toPath: string) => string,
  resolveModulePath: (importSpecifier: string, fromPath: string) => string | undefined,
  rootPath: string,
  turboOutputPath?: string,
  shouldTreatImportsAsNodeNext?: boolean
): GraphQLSourceImport[] {
  return collectImports(
    {
      ts,
      pluginConfig,
      resolveImport: (specifier, fromPath) => resolveModulePath(specifier, fromPath),
      rootPath,
      turboOutputPath,
      shouldTreatImportsAsNodeNext,
    },
    sourceFile
  );
}

export async function* _runTurbo(params: TurboParams): AsyncIterableIterator<TurboSignal> {
  const schemaNames = getSchemaNamesFromConfig(params.pluginConfig);
  const factory = programFactory(params);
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

  // NOTE: We add our override declaration here before loading all files
  // This sets `__cacheDisabled` on the turbo cache, which disables the cache temporarily
  // If we don't disable the cache then we couldn't regenerate it from inferred types
  factory.addSourceFile({
    fileId: '__gql-tada-override__.d.ts',
    sourceText: DECLARATION_OVERRIDE,
    scriptKind: ts.ScriptKind.TS,
  });

  const externalFiles = factory.createExternalFiles();
  if (externalFiles.length) {
    yield { kind: 'EXTERNAL_WARNING' };
    await factory.addVirtualFiles(externalFiles);
  }

  // Initially, we only build the program to count files
  // Later, we may reinstantiate to free up memory between batches
  let container = factory.build();
  let pluginInfo = container.buildPluginInfo(params.pluginConfig);
  const turboOutputPaths = new Set(
    getTurboOutputPaths(params.turboOutputPath).map((fileName) => path.resolve(fileName))
  );
  const fileNames = factory.rootFileNames.filter((fileName) =>
    shouldScanTurboFile(fileName, turboOutputPaths)
  );

  yield {
    kind: 'FILE_COUNT',
    fileCount: fileNames.length,
  };

  const uniqueGraphQLSources = new Map<string, GraphQLSourceFile>();
  const traces = new Map<string, string | undefined>();
  const resolver: ModuleResolver = { host: undefined, resolutionCache: undefined };

  let checker = container.program.getTypeChecker();
  const documentHasher = createDocumentHasher({
    ts,
    get checker() {
      return checker;
    },
    schemaFingerprints: computeSchemaFingerprints(params),
    optionsFingerprint: getTypeOptionsFingerprint(container.program.getCompilerOptions(), {
      name: 'typescript',
      version: ts.version,
    }),
  });

  const ctx: TurboContext = {
    ts,
    get info() {
      return pluginInfo;
    },
    graphqlsp: { findAllCallExpressions },
    get checker() {
      return checker;
    },
    schemaNames,
    documentHasher,
    getCachedDocuments,
    getSourcePosition: (sourceFile, position) => container.getSourcePosition(sourceFile, position),
    resolveImport: (specifier, fromPath) =>
      resolveModulePath(specifier, fromPath, container.program, resolver),
    onGraphQLSource(graphqlSourcePath, schemaName) {
      if (uniqueGraphQLSources.has(graphqlSourcePath)) return;
      const graphqlSourceFile = container.program.getSourceFile(graphqlSourcePath);
      if (!graphqlSourceFile) return;
      uniqueGraphQLSources.set(graphqlSourcePath, {
        absolutePath: graphqlSourcePath,
        imports: collectImportsFromSourceFile(
          graphqlSourceFile,
          params.pluginConfig,
          factory.resolveModuleName.bind(factory),
          factory.resolveModulePath.bind(factory),
          params.rootPath,
          getTurboOutputPath(params.turboOutputPath, schemaName),
          !!factory.wasOriginallyNodeNext
        ),
      });
    },
  };

  const isHeapOverSoftLimit = (): boolean => {
    if (process.memoryUsage().heapUsed < HEAP_SOFT_LIMIT_BYTES) return false;
    forceGc();
    return process.memoryUsage().heapUsed >= HEAP_SOFT_LIMIT_BYTES;
  };

  let filesInBatch = 0;

  for (const fileName of fileNames) {
    // When heap or batch limit is reached, rotate out the type checker
    if (filesInBatch > 0 && (filesInBatch >= TURBO_MAX_BATCH || isHeapOverSoftLimit())) {
      container = factory.build();
      pluginInfo = container.buildPluginInfo(params.pluginConfig);
      forceGc();
      checker = container.program.getTypeChecker();
      filesInBatch = 0;
    }

    const sourceFile = container.getSourceFile(fileName);
    if (!sourceFile) continue;

    const { filePath, documents, warnings } = collectTurboDocuments(ctx, sourceFile, traces);
    filesInBatch++;

    yield {
      kind: 'FILE_TURBO',
      filePath,
      documents,
      warnings,
    };
  }

  if (uniqueGraphQLSources.size > 0) {
    yield {
      kind: 'GRAPHQL_SOURCES',
      sources: Array.from(uniqueGraphQLSources.values()),
    };
  }
}

let cachedGc: (() => void) | null | undefined;

function forceGc(): void {
  if (cachedGc === undefined) {
    const existing = (globalThis as { gc?: () => void }).gc;
    if (typeof existing === 'function') {
      cachedGc = existing;
    } else {
      // NOTE: If gc isn't available, try to retrieve it via `node:vm`
      try {
        v8.setFlagsFromString('--expose-gc');
        cachedGc = vm.runInNewContext('gc') as () => void;
        v8.setFlagsFromString('--no-expose-gc');
      } catch {
        cachedGc = null;
      }
    }
  }
  if (cachedGc) cachedGc();
}

export const runTurbo = expose(_runTurbo);
