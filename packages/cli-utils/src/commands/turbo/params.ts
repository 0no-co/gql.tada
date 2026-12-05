import * as fs from 'node:fs';
import * as path from 'node:path';
import * as crypto from 'node:crypto';
import type { GraphQLSPConfig } from '@gql.tada/internal';
import { getSchemaNamesFromConfig, getSchemaConfigForName } from '@gql.tada/internal';

import type { TurboPath } from './types';

export interface TurboParams {
  rootPath: string;
  tsconfigPath?: string;
  configPath: string;
  pluginConfig: GraphQLSPConfig;
  turboOutputPath: string | TurboPath[];
}

export function computeSchemaFingerprints(params: TurboParams): Map<string | null, string> {
  const fingerprints = new Map<string | null, string>();
  const configDir = path.dirname(params.configPath);
  for (const schemaName of getSchemaNamesFromConfig(params.pluginConfig)) {
    const schemaConfig = getSchemaConfigForName(params.pluginConfig, schemaName || undefined);
    const outputLocation = schemaConfig && schemaConfig.tadaOutputLocation;
    if (!outputLocation) continue;

    let contents: string;
    try {
      contents = fs.readFileSync(path.resolve(configDir, outputLocation), 'utf8');
    } catch {
      continue;
    }

    // NOTE: CRLF checkouts (e.g. with `core.autocrlf` on Windows) must keep the same fingerprint
    const normalizedContents = contents.replace(/\r\n/g, '\n');
    const hash = crypto.createHash('sha256').update(normalizedContents).digest('hex');
    fingerprints.set(schemaName, `sha256:${hash.slice(0, 32)}`);
  }
  return fingerprints;
}

export function getTurboOutputPath(
  turboOutputPath: string | TurboPath[],
  schemaName: string | null
): string | undefined {
  if (typeof turboOutputPath === 'string') return turboOutputPath;
  return turboOutputPath.find((cfg) => cfg.schemaName === schemaName)?.path;
}

export function getTurboOutputPaths(turboOutputPath: string | TurboPath[]): string[] {
  return typeof turboOutputPath === 'string'
    ? [turboOutputPath]
    : turboOutputPath.map((cfg) => cfg.path);
}

/** Disables the turbo cache, so documents' types are inferred rather than read from it. */
export const DECLARATION_OVERRIDE = `
import * as _gqlTada from 'gql.tada';
declare module 'gql.tada' {
  interface setupCache {
    readonly __cacheDisabled: true;
  }
}
`.trim();
