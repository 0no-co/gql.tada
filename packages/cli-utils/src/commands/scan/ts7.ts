import type { GraphQLSPConfig } from '@gql.tada/internal';
import { getSchemaNamesFromConfig } from '@gql.tada/internal';

import type { TS7ProjectParams } from '../shared/ts7';
import { withTS7Project } from '../shared/ts7';
import type { ScanContext } from './documents';
import { scanSourceFile, shouldScanFile } from './documents';
import type { ScanSignal } from './types';

export interface TS7ScanParams extends TS7ProjectParams {
  pluginConfig: GraphQLSPConfig;
}

/** Scans documents on the TypeScript 7.1 API (`typescript@>=7.1` or tsrs).
 *
 * @remarks
 * The TypeScript 7.1 API is synchronous and its project is disposed once it's
 * done, so all files are scanned before any of them are reported.
 */
export async function* runTS7Scan(params: TS7ScanParams): AsyncIterableIterator<ScanSignal> {
  const results = await withTS7Project('Scanning documents', params, (project, graphqlsp) => {
    const ctx: ScanContext = {
      ts: project.typescript,
      info: project.host,
      graphqlsp,
      schemaNames: getSchemaNamesFromConfig(params.pluginConfig),
      getSourcePosition: project.getSourcePosition,
      resolveModulePath: (_specifier, _fromPath, node) =>
        project.resolveModule(node, node.getSourceFile()),
    };
    const results: ReturnType<typeof scanSourceFile>[] = [];
    // NOTE: Like on TypeScript 5/6, the configuration's root files are scanned,
    // sorted, since the order they're listed in may differ
    for (const fileName of [...project.rootFileNames].sort()) {
      if (!shouldScanFile(fileName)) continue;
      const sourceFile = project.getSourceFile(fileName);
      if (sourceFile) results.push(scanSourceFile(ctx, sourceFile));
    }
    return results;
  });

  yield { kind: 'FILE_COUNT', fileCount: results.length };
  for (const result of results) yield { kind: 'FILE_SCAN', ...result };
}
