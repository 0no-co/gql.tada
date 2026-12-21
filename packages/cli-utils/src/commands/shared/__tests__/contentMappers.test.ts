import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

import type { ProjectContext } from '../projects';
import { getContentMapperWarning, readContentMapperExtensions } from '../contentMappers';

const tempDirs: string[] = [];

afterEach(() => {
  for (const dir of tempDirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

const createProject = (
  configs: Record<string, unknown>,
  packages: Record<string, string> = {}
): ProjectContext => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gql-tada-content-mappers-'));
  tempDirs.push(dir);
  for (const [fileName, config] of Object.entries(configs))
    fs.writeFileSync(path.join(dir, fileName), JSON.stringify(config));
  for (const [name, version] of Object.entries(packages)) {
    const packageDir = path.join(dir, 'node_modules', name);
    fs.mkdirSync(packageDir, { recursive: true });
    fs.writeFileSync(path.join(packageDir, 'package.json'), JSON.stringify({ name, version }));
  }
  const tsconfigPath = path.join(dir, 'tsconfig.json');
  const configPath = configs['tsconfig.base.json']
    ? path.join(dir, 'tsconfig.base.json')
    : tsconfigPath;
  return {
    configResult: { pluginConfig: {}, configPath, tsconfigPath, rootPath: dir },
    pluginConfig: {} as ProjectContext['pluginConfig'],
    projectPath: dir,
    label: 'tsconfig.json',
  };
};

// eslint-disable-next-line no-control-regex
const stripAnsi = (text: string) => text.replace(/\x1b\[[0-9;]*m/g, '');

describe('readContentMapperExtensions', () => {
  it('returns null without content mappers', async () => {
    const project = createProject({ 'tsconfig.json': { compilerOptions: {} } });
    expect(await readContentMapperExtensions(project)).toBe(null);
  });

  it("collects the extensions of the project's and its plugin config's content mappers", async () => {
    const project = createProject({
      'tsconfig.json': {
        extends: './tsconfig.base.json',
        contentMappers: [{ package: '@vue/content-mapper', extensions: ['.vue'] }],
      },
      'tsconfig.base.json': {
        contentMappers: [{ package: '@gql.tada/content-mapper', extensions: ['.GraphQL'] }],
      },
    });
    expect((await readContentMapperExtensions(project))!.sort()).toEqual(['.graphql', '.vue']);
  });
});

describe('getContentMapperWarning', () => {
  const project = (packages?: Record<string, string>) =>
    createProject(
      {
        'tsconfig.json': {
          contentMappers: [{ package: '@vue/content-mapper', extensions: ['.vue'] }],
        },
      },
      packages
    );

  it('warns that mapped files are skipped without --runExternalCode', async () => {
    const warning = await getContentMapperWarning(project(), 'typescript', false);
    expect(stripAnsi(warning!)).toContain('documents in .vue files');
    expect(stripAnsi(warning!)).toContain('--runExternalCode');
  });

  it("warns that tsrs's development builds don't run content mappers", async () => {
    const tsrs = { tsrs: '0.18.0-ts7.1.0-dev.20260929' };
    const warning = await getContentMapperWarning(project(tsrs), 'tsrs', true);
    expect(stripAnsi(warning!)).toContain('tsrs only runs through its API since 7.1.0');
  });

  it('treats tsrs 7.1.0 like TypeScript 7', async () => {
    const tsrs = { tsrs: '7.1.0' };
    const warning = await getContentMapperWarning(project(tsrs), 'tsrs', false);
    expect(stripAnsi(warning!)).toContain('--runExternalCode');
    expect(await getContentMapperWarning(project(tsrs), 'tsrs', true)).toBe(null);
  });

  it("doesn't warn with --runExternalCode on TypeScript 7", async () => {
    expect(await getContentMapperWarning(project(), 'typescript', true)).toBe(null);
  });
});
