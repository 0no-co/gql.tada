import ts from 'typescript';
import v8 from 'node:v8';
import vm from 'node:vm';
import { getSchemaNamesFromConfig } from '@gql.tada/internal';
import { findAllCallExpressions } from '@0no-co/graphqlsp/api';

import type { ProgramContainer, PluginCreateInfo } from '../../ts';
import { programFactory } from '../../ts';
import { expose } from '../../threads';
import type { ScanContext } from './documents';
import { scanSourceFile, shouldScanFile } from './documents';

import type { ScanParams, ScanSignal } from './types';

const HEAP_SOFT_LIMIT_BYTES = 2_500 * 1_024 * 1_024;
const SCAN_MAX_BATCH = 1_000;

async function* _runScan(params: ScanParams): AsyncIterableIterator<ScanSignal> {
  const schemaNames = getSchemaNamesFromConfig(params.pluginConfig);
  const factory = programFactory(params);

  const externalFiles = factory.createExternalFiles();
  if (externalFiles.length) {
    yield { kind: 'EXTERNAL_WARNING' };
    await factory.addVirtualFiles(externalFiles);
  }

  let container = factory.build();
  let pluginInfo = container.buildPluginInfo(params.pluginConfig);
  const fileNames = factory.rootFileNames.filter(shouldScanFile);

  yield { kind: 'FILE_COUNT', fileCount: fileNames.length };

  const getContext = (container: ProgramContainer, pluginInfo: PluginCreateInfo): ScanContext => ({
    ts,
    info: pluginInfo,
    graphqlsp: { findAllCallExpressions },
    schemaNames,
    getSourcePosition: (sourceFile, position) => container.getSourcePosition(sourceFile, position),
    resolveModulePath: (specifier, fromPath) => factory.resolveModulePath(specifier, fromPath),
  });

  const isHeapOverSoftLimit = (): boolean => {
    if (process.memoryUsage().heapUsed < HEAP_SOFT_LIMIT_BYTES) return false;
    forceGc();
    return process.memoryUsage().heapUsed >= HEAP_SOFT_LIMIT_BYTES;
  };

  let filesInBatch = 0;

  for (const fileName of fileNames) {
    // When heap or batch limit is reached, rotate the program to free source files.
    if (filesInBatch > 0 && (filesInBatch >= SCAN_MAX_BATCH || isHeapOverSoftLimit())) {
      container = factory.build();
      pluginInfo = container.buildPluginInfo(params.pluginConfig);
      forceGc();
      filesInBatch = 0;
    }

    const sourceFile = container.getSourceFile(fileName);
    if (!sourceFile) continue;

    const { filePath, documents, imports, warnings } = scanSourceFile(
      getContext(container, pluginInfo),
      sourceFile
    );
    filesInBatch++;

    yield { kind: 'FILE_SCAN', filePath, documents, imports, warnings };
  }
}

let cachedGc: (() => void) | null | undefined;

function forceGc(): void {
  if (cachedGc === undefined) {
    const existing = (globalThis as { gc?: () => void }).gc;
    if (typeof existing === 'function') {
      cachedGc = existing;
    } else {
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

export const runScan = expose(_runScan);
