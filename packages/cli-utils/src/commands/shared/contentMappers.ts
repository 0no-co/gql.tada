import { readTSConfigFile } from '@gql.tada/internal';

import type { ProjectContext } from './projects';
import type { CompilerName } from './compiler';
import { runsContentMappers } from './compiler';
import { code } from './logger';

/** Reads the file extensions the project's content mappers (`contentMappers`) map.
 *
 * @remarks
 * Content mappers are read from the project's `tsconfig.json`, and from the one
 * defining its plugin config.
 *
 * @returns the mapped extensions, or `null` if no content mappers are configured
 */
export const readContentMapperExtensions = async (
  project: ProjectContext
): Promise<string[] | null> => {
  const { tsconfigPath, configPath } = project.configResult;
  let extensions: Set<string> | null = null;
  for (const configFile of new Set([tsconfigPath, configPath])) {
    let contentMappers: unknown;
    try {
      contentMappers = ((await readTSConfigFile(configFile)) as { contentMappers?: unknown })
        .contentMappers;
    } catch {
      continue;
    }
    if (!Array.isArray(contentMappers) || !contentMappers.length) continue;
    extensions = extensions || new Set();
    for (const contentMapper of contentMappers) {
      if (contentMapper && Array.isArray(contentMapper.extensions)) {
        for (const extension of contentMapper.extensions)
          if (typeof extension === 'string') extensions.add(extension.toLowerCase());
      }
    }
  }
  return extensions && [...extensions];
};

/** Describes the files a project's content mappers map, e.g. "`.vue` and `.graphql` files". */
export const describeMappedFiles = (extensions: readonly string[]): string => {
  if (!extensions.length) return 'content-mapped files';
  const names = extensions.map((extension) => code(extension));
  const last = names.pop()!;
  return `${names.length ? `${names.join(', ')} and ${last}` : last} files`;
};

/** Gets a message explaining why a project's content-mapped files are skipped on TypeScript 7.1 or tsrs.
 *
 * @returns the message, or `null` if they aren't skipped
 */
export const getContentMapperWarning = async (
  project: ProjectContext,
  compiler: CompilerName,
  runExternalCode: boolean | undefined
): Promise<string | null> => {
  const extensions = await readContentMapperExtensions(project);
  if (!extensions) return null;
  const files = describeMappedFiles(extensions);
  if (!runsContentMappers(compiler, project.configResult)) {
    return (
      `This project configures ${code('"contentMappers"')}, which tsrs only runs through its API since 7.1.0.\n` +
      `Documents in ${files}, and documents imported from them, are skipped. Upgrade tsrs to 7.1.0 or newer.`
    );
  } else if (!runExternalCode) {
    return (
      `This project configures ${code('"contentMappers"')}, which only run with ${code('--runExternalCode')}.\n` +
      `Without it, documents in ${files}, and documents imported from them, are skipped.`
    );
  }
  return null;
};
