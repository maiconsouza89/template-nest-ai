import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import type { NestNodeApplication } from '@nestjs/platform-node';
import request from 'supertest';
import { z } from 'zod';
import { createTestApp } from './create-test-app.js';

const createWidgetSchema = z.object({
  name: z.string().min(1).max(50),
  size: z.number().int().positive().optional(),
});

@Controller('widgets')
class WidgetsController {
  @Post()
  create(@Body({ schema: createWidgetSchema }) body: unknown) {
    return body;
  }

  @Get()
  list(
    @Query({ schema: z.object({ since: z.coerce.date() }) }) query: unknown,
  ) {
    return query;
  }

  @Get(':id')
  findOne(@Param('id', { schema: z.uuid() }) id: string) {
    return { id };
  }
}

const metadata = { controllers: [WidgetsController] };

describe('OpenAPI (e2e)', () => {
  describe('enabled', () => {
    let app: NestNodeApplication;

    beforeAll(async () => {
      app = await createTestApp(metadata, { openapiEnabled: true });
    });

    afterAll(async () => {
      await app.close();
    });

    const document = async () =>
      (await request(app.getHttpServer()).get('/docs-json').expect(200)).body;

    it('serves Swagger UI at /docs', async () => {
      const res = await request(app.getHttpServer()).get('/docs').expect(200);
      expect(res.headers['content-type']).toMatch(/^text\/html/);
      expect(res.text).toContain('swagger-ui');
    });

    it('serves the assets of Swagger UI', async () => {
      const res = await request(app.getHttpServer())
        .get('/docs/swagger-ui-bundle.js')
        .expect(200);
      expect(res.headers['content-type']).toMatch(/javascript/);
    });

    it('does not ask browsers to upgrade the assets to HTTPS', async () => {
      const res = await request(app.getHttpServer()).get('/docs').expect(200);
      expect(res.headers['content-security-policy']).not.toContain(
        'upgrade-insecure-requests',
      );
    });

    it('serves the document as JSON only', async () => {
      await request(app.getHttpServer()).get('/docs-yaml').expect(404);
    });

    it('keeps a schema with no JSON Schema form in the document', async () => {
      const { paths } = await document();
      expect(paths['/api/v1/widgets'].get.parameters).toEqual([
        expect.objectContaining({ name: 'since', in: 'query' }),
      ]);
    });

    it('lists the business routes under /api/v1', async () => {
      const { paths } = await document();
      expect(Object.keys(paths)).toEqual([
        '/api/v1/widgets',
        '/api/v1/widgets/{id}',
      ]);
    });

    it('describes the request body from its Zod schema', async () => {
      const { paths, components } = await document();
      const body =
        paths['/api/v1/widgets'].post.requestBody.content['application/json']
          .schema;
      const schema = body.$ref
        ? components.schemas[body.$ref.split('/').pop()]
        : body;
      expect(schema).toMatchObject({
        type: 'object',
        required: ['name'],
        properties: {
          name: { type: 'string', minLength: 1, maxLength: 50 },
          size: { type: 'integer' },
        },
      });
    });

    it('describes a path parameter from its Zod schema', async () => {
      const { paths } = await document();
      expect(paths['/api/v1/widgets/{id}'].get.parameters).toEqual([
        expect.objectContaining({
          name: 'id',
          in: 'path',
          required: true,
          schema: expect.objectContaining({ type: 'string', format: 'uuid' }),
        }),
      ]);
    });

    it('documents the errors of every route as problem details', async () => {
      const { paths, components } = await document();
      for (const operation of [
        paths['/api/v1/widgets'].post,
        paths['/api/v1/widgets/{id}'].get,
      ]) {
        expect(operation.responses.default.content).toEqual({
          'application/problem+json': {
            schema: { $ref: '#/components/schemas/ProblemDetails' },
          },
        });
      }
      expect(components.schemas.ProblemDetails).toMatchObject({
        type: 'object',
        required: [
          'type',
          'title',
          'status',
          'detail',
          'instance',
          'requestId',
        ],
        properties: { errors: { type: 'array' } },
      });
      expect(components.schemas.ProblemDetails).not.toHaveProperty(
        'additionalProperties',
      );
    });
  });

  describe('disabled', () => {
    let app: NestNodeApplication;

    beforeAll(async () => {
      app = await createTestApp(metadata, { openapiEnabled: false });
    });

    afterAll(async () => {
      await app.close();
    });

    it.each(['/docs', '/docs-json'])('answers %s with 404', async (path) => {
      const res = await request(app.getHttpServer()).get(path).expect(404);
      expect(res.body.type).toBe('/problems/not_found');
    });
  });
});
