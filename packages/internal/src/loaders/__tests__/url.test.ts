import { expect, describe, it, afterEach } from 'vitest';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { buildSchema, executeSync, parse, printSchema } from 'graphql';

import { loadFromURL } from '../url';

const TEST_SDL = /* GraphQL */ `
  directive @myDir(
    oldArg: String @deprecated(reason: "legacy directive arg")
    activeArg: String
  ) on FIELD_DEFINITION

  input FilterInput {
    active: String
    legacy: String @deprecated(reason: "use active")
  }

  type Query {
    items(filter: FilterInput, oldParam: String @deprecated(reason: "use filter")): [String]
  }
`;

const testSchema = buildSchema(TEST_SDL);

type RequestHandler = (query: string) => {
  status?: number;
  body: Record<string, unknown> | string;
};

const servers: http.Server[] = [];

const startServer = async (
  handler: RequestHandler
): Promise<{ url: string; requests: string[] }> => {
  const requests: string[] = [];
  const server = http.createServer((req, res) => {
    let raw = '';
    req.setEncoding('utf8');
    req.on('data', (chunk: string) => {
      raw += chunk;
    });
    req.on('end', () => {
      const payload = JSON.parse(raw) as { query: string };
      requests.push(payload.query);
      const { status = 200, body } = handler(payload.query);
      res.statusCode = status;
      if (typeof body === 'string') {
        res.setHeader('content-type', 'text/plain');
        res.end(body);
      } else {
        res.setHeader('content-type', 'application/json');
        res.end(JSON.stringify(body));
      }
    });
  });

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  servers.push(server);
  const { port } = server.address() as AddressInfo;
  return { url: `http://127.0.0.1:${port}/graphql`, requests };
};

afterEach(async () => {
  while (servers.length > 0) {
    const server = servers.pop();
    if (server) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  }
});

describe('loadFromURL', () => {
  it('preserves deprecated input fields and arguments when __type returns null for built-in meta-types', async () => {
    const { url, requests } = await startServer((query) => {
      if (query.includes('IntrospectSupportQuery')) {
        return {
          body: {
            data: {
              directive: null,
              field: null,
              type: null,
              inputValue: null,
            },
          },
        };
      }
      return {
        body: executeSync({ schema: testSchema, document: parse(query) }) as Record<
          string,
          unknown
        >,
      };
    });

    const loader = loadFromURL({ url });
    const result = await loader.load();
    const sdl = printSchema(result.schema);

    expect(sdl).toContain('legacy: String @deprecated(reason: "use active")');
    expect(sdl).toContain('oldParam: String @deprecated(reason: "use filter")');
    expect(sdl).toContain('oldArg: String @deprecated(reason: "legacy directive arg")');
    expect(requests).toHaveLength(2);

    // Subsequent reloads reuse cached supported features without re-probing
    await loader.load(true);
    expect(requests).toHaveLength(3);
  });

  it('preserves deprecated input fields when only __InputValue returns null', async () => {
    const { url, requests } = await startServer((query) => {
      const exec = executeSync({ schema: testSchema, document: parse(query) }) as {
        data?: Record<string, unknown>;
      };
      if (query.includes('IntrospectSupportQuery') && exec.data) {
        return {
          body: {
            data: {
              ...exec.data,
              inputValue: null,
            },
          },
        };
      }
      return { body: exec as Record<string, unknown> };
    });

    const loader = loadFromURL({ url });
    const result = await loader.load();
    const sdl = printSchema(result.schema);

    expect(sdl).toContain('legacy: String @deprecated(reason: "use active")');
    expect(requests).toHaveLength(2);
    expect(requests[1]).toContain('specifiedByURL');
    expect(requests[1]).toContain('isRepeatable');
    expect(requests[1]).toContain('inputFields(includeDeprecated: true)');
  });

  it('falls back to inputValueDeprecation alone if args(includeDeprecated: true) fails', async () => {
    const { url, requests } = await startServer((query) => {
      if (query.includes('IntrospectSupportQuery')) {
        return {
          body: {
            data: {
              directive: null,
              field: null,
              type: null,
              inputValue: null,
            },
          },
        };
      }
      if (query.includes('args(includeDeprecated: true)')) {
        return {
          status: 400,
          body: {
            errors: [{ message: 'Unknown argument "includeDeprecated" on field "__Field.args".' }],
          },
        };
      }
      return {
        body: executeSync({ schema: testSchema, document: parse(query) }) as Record<
          string,
          unknown
        >,
      };
    });

    const loader = loadFromURL({ url });
    const result = await loader.load();
    const sdl = printSchema(result.schema);

    expect(sdl).toContain('legacy: String @deprecated(reason: "use active")');
    expect(requests).toHaveLength(3);
  });

  it('falls back to base features when a gateway returns null meta-types and rejects inputValueDeprecation', async () => {
    const { url, requests } = await startServer((query) => {
      if (query.includes('IntrospectSupportQuery')) {
        return {
          body: {
            data: {
              directive: null,
              field: null,
              type: null,
              inputValue: null,
            },
          },
        };
      }
      if (query.includes('inputFields(includeDeprecated: true)')) {
        return {
          status: 400,
          body: {
            errors: [{ message: 'Cannot query field "isDeprecated" on type "__InputValue".' }],
          },
        };
      }
      return {
        body: executeSync({ schema: testSchema, document: parse(query) }) as Record<
          string,
          unknown
        >,
      };
    });

    const loader = loadFromURL({ url });
    const result = await loader.load();
    const sdl = printSchema(result.schema);

    expect(sdl).toContain('active: String');
    expect(sdl).not.toContain('legacy: String');

    const countBeforeReload = requests.length;
    await loader.load(true);
    expect(requests).toHaveLength(countBeforeReload + 1);
  });

  it('respects an explicit negative __InputValue probe without extra requests', async () => {
    const { url, requests } = await startServer((query) => {
      if (query.includes('IntrospectSupportQuery')) {
        return {
          body: {
            data: {
              directive: { fields: [{ name: 'args', args: [] }] },
              field: { fields: [{ name: 'args', args: [] }] },
              type: { fields: [{ name: 'name' }] },
              inputValue: { fields: [{ name: 'name' }, { name: 'type' }] },
            },
          },
        };
      }
      return {
        body: executeSync({ schema: testSchema, document: parse(query) }) as Record<
          string,
          unknown
        >,
      };
    });

    const loader = loadFromURL({ url });
    const result = await loader.load();
    const sdl = printSchema(result.schema);

    expect(sdl).toContain('active: String');
    expect(sdl).not.toContain('legacy: String');
    expect(requests).toHaveLength(2);
    expect(requests[1]).not.toContain('inputFields(includeDeprecated: true)');
  });

  it('rethrows non-GraphQL errors during fallback introspection instead of swallowing them', async () => {
    const { url } = await startServer((query) => {
      if (query.includes('IntrospectSupportQuery')) {
        return {
          body: {
            data: {
              directive: null,
              field: null,
              type: null,
              inputValue: null,
            },
          },
        };
      }
      return {
        status: 500,
        body: 'Internal Server Error',
      };
    });

    const loader = loadFromURL({ url });
    await expect(loader.load()).rejects.toThrow();
  });
});
