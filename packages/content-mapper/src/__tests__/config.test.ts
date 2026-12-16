import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';

import { parseJSONC, readProjectConfig } from '../config';

let root: string;

const write = (file: string, content: string) => {
  const target = path.join(root, file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content);
  return target;
};

beforeEach(() => {
  root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'content-mapper-config-')));
});

afterEach(() => {
  fs.rmSync(root, { recursive: true, force: true });
});

describe('parseJSONC', () => {
  it('accepts comments, trailing commas and a BOM, but keeps strings intact', () => {
    const input = '﻿{\n  // comment\n  "a": "//not a comment", /* block */\n  "b": [1, 2,],\n}\n';
    expect(parseJSONC(input)).toEqual({ a: '//not a comment', b: [1, 2] });
  });

  it('treats blank files as empty configs', () => {
    expect(parseJSONC('  \n')).toEqual({});
  });
});

describe('readProjectConfig', () => {
  it('reads a single SDL schema relative to the project tsconfig', () => {
    const tsconfig = write(
      'tsconfig.json',
      `{
        "compilerOptions": {
          // GraphQLSP's config
          "plugins": [{ "name": "@0no-co/graphqlsp", "schema": "./schema.graphql", "tadaOutputLocation": "./src/graphql-env.d.ts" }],
        },
      }`
    );
    expect(readProjectConfig(tsconfig)).toEqual({
      schemas: [{ file: path.join(root, 'schema.graphql'), format: 'sdl' }],
      configFiles: [tsconfig],
    });
  });

  it('follows extends and resolves paths against the extending tsconfig', () => {
    const base = write(
      'configs/base.json',
      JSON.stringify({
        compilerOptions: {
          plugins: [
            {
              name: 'gql.tada/ts-plugin',
              schemas: [
                { name: 'a', schema: './schemas/a.graphql', tadaOutputLocation: './a.d.ts' },
                { name: 'b', schema: '${configDir}/schemas/b.gql', tadaOutputLocation: './b.d.ts' },
                {
                  name: 'c',
                  schema: 'https://example.com/graphql',
                  tadaOutputLocation: './c.d.ts',
                },
                { name: 'd', schema: './schemas/d.json', tadaOutputLocation: './d.d.ts' },
              ],
            },
          ],
        },
      })
    );
    const tsconfig = write('tsconfig.json', JSON.stringify({ extends: './configs/base' }));
    expect(readProjectConfig(tsconfig)).toEqual({
      schemas: [
        { file: path.join(root, 'schemas/a.graphql'), format: 'sdl', name: 'a' },
        { file: path.join(root, 'schemas/b.gql'), format: 'sdl', name: 'b' },
        { file: path.join(root, 'schemas/d.json'), format: 'json', name: 'd' },
      ],
      configFiles: [tsconfig, base],
    });
  });

  it('follows extends into packages', () => {
    write(
      'node_modules/shared-config/tsconfig.json',
      JSON.stringify({
        compilerOptions: { plugins: [{ name: '@0no-co/graphqlsp', schema: './schema.graphql' }] },
      })
    );
    write('node_modules/shared-config/package.json', JSON.stringify({ name: 'shared-config' }));
    const tsconfig = write('tsconfig.json', JSON.stringify({ extends: 'shared-config' }));
    expect(readProjectConfig(tsconfig).schemas).toEqual([
      { file: path.join(root, 'schema.graphql'), format: 'sdl' },
    ]);
  });

  it('resolves workspace schema exports from the project even when the config is inherited', () => {
    write(
      'api/package.json',
      JSON.stringify({
        name: '@scope/api',
        exports: { './schema.graphql': './dist/schema.graphql' },
      })
    );
    const file = write('api/dist/schema.graphql', 'type Query { hello: String }');
    fs.mkdirSync(path.join(root, 'app/node_modules/@scope'), { recursive: true });
    fs.symlinkSync(
      path.join(root, 'api'),
      path.join(root, 'app/node_modules/@scope/api'),
      'junction'
    );
    const base = write(
      'base.json',
      JSON.stringify({
        compilerOptions: {
          plugins: [
            {
              name: 'gql.tada/ts-plugin',
              schemas: [{ name: 'api', schema: '@scope/api/schema.graphql' }],
            },
          ],
        },
      })
    );
    const tsconfig = write('app/tsconfig.json', JSON.stringify({ extends: '../base.json' }));
    expect(readProjectConfig(tsconfig)).toEqual({
      schemas: [{ name: 'api', file, format: 'sdl' }],
      configFiles: [tsconfig, base],
    });
  });

  it('infers the schema format from the exported file', () => {
    write(
      'node_modules/api/package.json',
      JSON.stringify({ exports: { './schema': './api.json' } })
    );
    const file = write('node_modules/api/api.json', '{}');
    const tsconfig = write(
      'tsconfig.json',
      JSON.stringify({
        compilerOptions: { plugins: [{ name: '@0no-co/graphqlsp', schema: 'api/schema' }] },
      })
    );
    expect(readProjectConfig(tsconfig).schemas).toEqual([{ file, format: 'json' }]);
  });

  it('keeps bare local paths for existing files and for schemas yet to be generated', () => {
    const file = write('schemas/api.gql', 'type Query { local: String }');
    write('node_modules/schemas/api.gql', 'type Query { other: String }');
    const tsconfig = write(
      'tsconfig.json',
      JSON.stringify({
        compilerOptions: {
          plugins: [
            {
              name: 'gql.tada/ts-plugin',
              schemas: [
                { name: 'local', schema: 'schemas/api.gql' },
                { name: 'generated', schema: 'generated/schema.graphql' },
              ],
            },
          ],
        },
      })
    );
    expect(readProjectConfig(tsconfig).schemas).toEqual([
      { name: 'local', file, format: 'sdl' },
      { name: 'generated', file: path.join(root, 'generated/schema.graphql'), format: 'sdl' },
    ]);
  });

  it('prefers the nearest plugin config', () => {
    write(
      'base.json',
      JSON.stringify({
        compilerOptions: { plugins: [{ name: '@0no-co/graphqlsp', schema: './base.graphql' }] },
      })
    );
    const tsconfig = write(
      'tsconfig.json',
      JSON.stringify({
        extends: './base.json',
        compilerOptions: { plugins: [{ name: '@0no-co/graphqlsp', schema: './own.graphql' }] },
      })
    );
    expect(readProjectConfig(tsconfig).schemas).toEqual([
      { file: path.join(root, 'own.graphql'), format: 'sdl' },
    ]);
  });

  it('reads JSON introspection schemas', () => {
    const tsconfig = write(
      'tsconfig.json',
      JSON.stringify({
        compilerOptions: {
          plugins: [{ name: '@0no-co/graphqlsp', schema: './introspection.json' }],
        },
      })
    );
    expect(readProjectConfig(tsconfig).schemas).toEqual([
      { file: path.join(root, 'introspection.json'), format: 'json' },
    ]);
  });

  it('returns no schemas without a plugin config, a config file, or for cyclic extends', () => {
    const tsconfig = write('tsconfig.json', JSON.stringify({ compilerOptions: { strict: true } }));
    expect(readProjectConfig(tsconfig).schemas).toEqual([]);
    expect(readProjectConfig('')).toEqual({ schemas: [], configFiles: [] });
    const cyclic = write('a.json', JSON.stringify({ extends: './b.json' }));
    write('b.json', JSON.stringify({ extends: './a.json' }));
    expect(readProjectConfig(cyclic).schemas).toEqual([]);
  });
});
