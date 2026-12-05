import type { GraphQLSPConfig } from '@gql.tada/internal';
import { getSchemaNamesFromConfig } from '@gql.tada/internal';

import type { TS7ProjectParams } from '../shared/ts7';
import { withTS7Project, getTS7SourcePosition } from '../shared/ts7';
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
 * done, so all files are scanned before any of them are reported. Imports are
 * resolved through the checker's module symbols, since the TypeScript 7.1 API
 * has no standalone module resolution.
 */
export async function* runTS7Scan(params: TS7ScanParams): AsyncIterableIterator<ScanSignal> {
  const results = await withTS7Project('Scanning documents', params, (project, graphqlsp) => {
    const { checker } = project;
    const ctx: ScanContext = {
      ts: project.typescript,
      info: project.host,
      graphqlsp,
      schemaNames: getSchemaNamesFromConfig(params.pluginConfig),
      getSourcePosition: getTS7SourcePosition,
      resolveModulePath(_specifier, _fromPath, node) {
        const symbol = checker.getSymbolAtLocation(node);
        const declaration = symbol && symbol.declarations && symbol.declarations[0];
        return declaration ? declaration.getSourceFile().fileName : undefined;
      },
    };
    const results: ReturnType<typeof scanSourceFile>[] = [];
    // NOTE: The program lists files in dependency order, while TypeScript 5/6 scans
    // the configuration's root files, which are sorted
    for (const fileName of [...project.fileNames].sort()) {
      if (!shouldScanFile(fileName)) continue;
      const sourceFile = project.getSourceFile(fileName);
      if (sourceFile) results.push(scanSourceFile(ctx, sourceFile));
    }
    return results;
  });

  yield { kind: 'FILE_COUNT', fileCount: results.length };
  for (const result of results) yield { kind: 'FILE_SCAN', ...result };
}
