import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import type { NestNodeApplication } from '@nestjs/platform-node';
import request from 'supertest';
import { z } from 'zod';
import { AppModule } from '../src/app.module.js';
import { createTestApp } from './create-test-app.js';

interface Operation {
  security?: unknown;
  responses: Record<string, { description: string; content?: unknown }>;
}

interface Document {
  components: {
    securitySchemes: unknown;
    schemas: Record<string, { example?: unknown }>;
  };
  paths: Record<string, Record<string, Operation>>;
}

describe('OpenAPI (e2e)', () => {
  let app: NestNodeApplication;
  let document: Document;

  beforeAll(async () => {
    app = await createTestApp({ imports: [AppModule] });
    ({ body: document } = await request(app.getHttpServer())
      .get('/docs-json')
      .expect(200));
  });

  afterAll(async () => {
    await app.close();
  });

  const http = () => request(app.getHttpServer());

  // `pnpm openapi` writes the file without the server, in the preview mode of
  // Nest: this is what tells that it writes what the server serves.
  it('the committed openapi.json is the document served at /docs-json', async () => {
    const committed: unknown = JSON.parse(
      await readFile(new URL('../openapi.json', import.meta.url), 'utf8'),
    );

    expect(committed).toEqual(document);
  });

  it('declares the session cookie as the scheme of the closed routes', () => {
    expect(document.components.securitySchemes).toEqual({
      cookie: { type: 'apiKey', in: 'cookie', name: '__Host-sid' },
    });
  });

  // Swagger does not read the authentication guard: a closed route repeats it
  // with `@ApiCookieAuth()`. Without a session, the guard answers before the
  // validation, so a route is closed exactly when it answers the guard's 401.
  it('asks for the session on exactly the routes the guard closes', async () => {
    const documented: string[] = [];
    const answered: string[] = [];
    for (const [path, operations] of Object.entries(document.paths)) {
      const url = path.replaceAll(/\{[^}]+\}/g, randomUUID());
      for (const [method, operation] of Object.entries(operations)) {
        const route = `${method.toUpperCase()} ${path}`;
        if (operation.security !== undefined) documented.push(route);
        const res = await http()[method as 'get'](url);
        if (res.body.type === '/problems/missing_credentials') {
          answered.push(route);
        }
      }
    }

    expect(documented).toEqual(answered);
    expect(documented).not.toHaveLength(0);
  });

  // A handler with no response decorator still gets a 200 or 201, with an
  // empty description and no body. A declared one has a description, and a
  // 200 or 201 also its body; a 202 or 204 has none.
  it('declares the success response of every operation, with its body', () => {
    const undeclared: string[] = [];
    for (const [path, operations] of Object.entries(document.paths)) {
      for (const [method, { responses }] of Object.entries(operations)) {
        const declared = Object.entries(responses).some(
          ([status, response]) =>
            status.startsWith('2') &&
            response.description !== '' &&
            (response.content !== undefined || ['202', '204'].includes(status)),
        );
        if (!declared) undeclared.push(`${method.toUpperCase()} ${path}`);
      }
    }

    expect(undeclared).toEqual([]);
  });

  // Swagger UI shows the `example` of a schema from `.meta({ id, example })`:
  // it has to pass the schema. Zod keeps those schemas by id in `_idmap`,
  // outside its documented API, so the test also checks that it found every
  // component of the document that has an example.
  it('gives every named schema an example that passes it', () => {
    const named = new Map(z.globalRegistry._idmap);
    const withExample = Object.entries(document.components.schemas)
      .filter(([, component]) => component.example !== undefined)
      .map(([id]) => id);
    const failing = withExample.filter((id) => {
      const schema = named.get(id);
      return (
        !schema ||
        !z.safeParse(schema, z.globalRegistry.get(schema)?.example).success
      );
    });

    expect(withExample).toContain('TaskResponse');
    expect(failing).toEqual([]);
  });
});
