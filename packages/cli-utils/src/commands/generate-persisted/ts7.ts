import type { GraphQLSPConfig } from '@gql.tada/internal';
import { getSchemaNamesFromConfig } from '@gql.tada/internal';

import type { TS7ProjectParams } from '../shared/ts7';
import { withTS7Project } from '../shared/ts7';
import { collectPersistedDocuments } from './documents';
import type { PersistedContext } from './documents';
import type { FilePersistedSignal } from './types';

export interface TS7PersistedParams extends TS7ProjectParams {
  disableNormalization: boolean;
  pluginConfig: GraphQLSPConfig;
}

/** Collects persisted documents on the TypeScript 7.1 API (`typescript@>=7.1` or tsrs).
 *
 * @remarks
 * The TypeScript 7.1 API is synchronous and its project is disposed once it's
 * done, so all files are collected before any of them are reported.
 */
export async function* runTS7Persisted(
  params: TS7PersistedParams
): AsyncIterableIterator<{ kind: 'FILE_COUNT'; fileCount: number } | FilePersistedSignal> {
  const results = await withTS7Project(
    'Generating persisted documents',
    params,
    (project, graphqlsp) => {
      const ctx: PersistedContext = {
        ts: project.typescript,
        info: project.host,
        graphqlsp,
        schemaNames: getSchemaNamesFromConfig(params.pluginConfig),
        disableNormalization: params.disableNormalization,
        getSourcePosition: project.getSourcePosition,
      };
      // NOTE: Like on TypeScript 5/6, all of the program's files are searched, including
      // imported files outside of the configuration's root files
      return project.fileNames.map((fileName) => {
        const sourceFile = project.getSourceFile(fileName);
        return sourceFile
          ? collectPersistedDocuments(ctx, sourceFile)
          : { filePath: fileName, documents: [], warnings: [] };
      });
    }
  );

  yield { kind: 'FILE_COUNT', fileCount: results.length };
  for (const result of results) yield { kind: 'FILE_PERSISTED', ...result };
}
