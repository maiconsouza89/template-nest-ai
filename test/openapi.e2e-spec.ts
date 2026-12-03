import { randomUUID } from 'node:crypto';
import type { NestNodeApplication } from '@nestjs/platform-node';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { createTestApp } from './create-test-app.js';

interface Document {
  components: { securitySchemes: unknown };
  paths: Record<string, Record<string, { security?: unknown }>>;
}

describe('OpenAPI security (e2e)', () => {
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

  it('declares the bearer scheme, so Swagger UI offers Authorize', () => {
    expect(document.components.securitySchemes).toEqual({
      bearer: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    });
  });

  // Swagger does not read the authentication guard: a closed route repeats it
  // with `@ApiBearerAuth()`. Without a token, the guard answers before the
  // validation, so a route is closed exactly when it answers the guard's 401.
  it('asks for the token on exactly the routes the guard closes', async () => {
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
});
