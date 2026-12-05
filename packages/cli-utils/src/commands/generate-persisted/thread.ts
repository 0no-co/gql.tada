import ts from 'typescript';
import type { GraphQLSPConfig } from '@gql.tada/internal';
import { getSchemaNamesFromConfig } from '@gql.tada/internal';

import {
  findAllPersistedCallExpressions,
  getDocumentReferenceFromTypeQuery,
  getDocumentReferenceFromDocumentNode,
  unrollTadaFragments,
} from '@0no-co/graphqlsp/api';

import { programFactory } from '../../ts';
import { expose } from '../../threads';

import { collectPersistedDocuments } from './documents';
import type { PersistedSignal } from './types';

export interface PersistedParams {
  disableNormalization: boolean;
  rootPath: string;
  tsconfigPath?: string;
  configPath: string;
  pluginConfig: GraphQLSPConfig;
}

async function* _runPersisted(params: PersistedParams): AsyncIterableIterator<PersistedSignal> {
  const factory = programFactory(params);

  const externalFiles = factory.createExternalFiles();
  if (externalFiles.length) {
    yield { kind: 'EXTERNAL_WARNING' };
    await factory.addVirtualFiles(externalFiles);
  }

  const container = factory.build();
  const sourceFiles = container.getSourceFiles();

  yield {
    kind: 'FILE_COUNT',
    fileCount: sourceFiles.length,
  };

  const ctx = {
    ts,
    info: container.buildPluginInfo(params.pluginConfig),
    graphqlsp: {
      findAllPersistedCallExpressions,
      getDocumentReferenceFromTypeQuery,
      getDocumentReferenceFromDocumentNode,
      unrollTadaFragments,
    },
    schemaNames: getSchemaNamesFromConfig(params.pluginConfig),
    disableNormalization: params.disableNormalization,
    getSourcePosition: (sourceFile: ts.SourceFile, position: number) =>
      container.getSourcePosition(sourceFile, position),
  };

  for (const sourceFile of sourceFiles) {
    yield { kind: 'FILE_PERSISTED', ...collectPersistedDocuments(ctx, sourceFile) };
  }
}

export const runPersisted = expose(_runPersisted);
