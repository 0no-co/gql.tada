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

/** The compiler options that change the types gql.tada infers for documents. */
export interface TypeOptions {
  strict?: boolean;
  strictNullChecks?: boolean;
  exactOptionalPropertyTypes?: boolean;
  noUncheckedIndexedAccess?: boolean;
}

/** Fingerprints the effective compiler options that change documents' types.
 *
 * @remarks
 * A cache written by one compiler may be read by another (e.g. TypeScript 5 and 7),
 * which may default these options differently: `strict` defaults to `true` from
 * TypeScript 6 on, so the same `tsconfig.json` may infer different types.
 *
 * @param compiler - the compiler, whose version determines `strict`'s default
 */
export function getTypeOptionsFingerprint(
  options: TypeOptions,
  compiler: { name: string; version: string }
): string {
  // NOTE: tsrs implements TypeScript 7, and is versioned separately
  const strictByDefault = compiler.name === 'tsrs' || !(parseInt(compiler.version, 10) < 6);
  const strict = options.strict ?? strictByDefault;
  const strictNullChecks = options.strictNullChecks ?? strict;
  return [
    strictNullChecks ? 'strictNullChecks' : '',
    options.exactOptionalPropertyTypes ? 'exactOptionalPropertyTypes' : '',
    options.noUncheckedIndexedAccess ? 'noUncheckedIndexedAccess' : '',
  ].join(',');
}

/** Gets the absolute paths of the configured gql.tada output files (`tadaOutputLocation`). */
export function getTadaOutputLocations(params: TurboParams): string[] {
  const configDir = path.dirname(params.configPath);
  const locations: string[] = [];
  for (const schemaName of getSchemaNamesFromConfig(params.pluginConfig)) {
    const schemaConfig = getSchemaConfigForName(params.pluginConfig, schemaName || undefined);
    const outputLocation = schemaConfig && schemaConfig.tadaOutputLocation;
    if (outputLocation) locations.push(path.resolve(configDir, outputLocation));
  }
  return locations;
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
