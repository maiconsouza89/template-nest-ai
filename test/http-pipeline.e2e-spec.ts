import { Public } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import {
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import type { NestNodeApplication } from '@nestjs/platform-node';
import { CapturingLogger } from '@nestjs/testing';
import { Throttle } from '@nestjs/throttler';
import request from 'supertest';
import { z } from 'zod';
import { AppModule } from '../src/app.module.js';
import { createTestApp, PROBLEM_JSON, signIn } from './create-test-app.js';

const ALLOWED_ORIGIN = 'https://app.example.com';

// The error a feature declares in its `<feature>.errors.ts`.
class WidgetNotFoundError extends NotFoundException {
  constructor() {
    super('Widget not found.', { errorCode: 'widget_not_found' });
  }
}

@Controller('widgets')
class WidgetsController {
  @Public()
  @Post()
  create(
    @Body({ schema: z.object({ name: z.string().min(1) }) }) body: object,
  ) {
    return body;
  }

  @Public()
  @Get()
  list(
    @Query({ schema: z.object({ limit: z.coerce.number().int().max(100) }) })
    query: object,
  ) {
    return query;
  }

  @Public()
  @Get('missing')
  missing() {
    throw new WidgetNotFoundError();
  }

  @Public()
  @Get('crash')
  crash() {
    throw new Error('the database password is hunter2');
  }

  @Get('limited')
  @Can.Anyone()
  @Throttle({ default: { limit: 2, ttl: 60_000 } })
  limited() {
    return { ok: true };
  }

  @Public()
  @Get(':id')
  findOne(@Param('id', { schema: z.uuid() }) id: string) {
    return { id };
  }
}

const metadata = { imports: [AppModule], controllers: [WidgetsController] };

describe('HTTP pipeline (e2e)', () => {
  let app: NestNodeApplication;
  const logger = new CapturingLogger();

  const http = () => request(app.getHttpServer());

  beforeAll(async () => {
    app = await createTestApp(metadata, {
      http: { corsOrigins: [ALLOWED_ORIGIN], openapiEnabled: true },
      rateLimit: true,
    });
    app.useLogger(logger);
  });

  afterAll(async () => {
    await app.close();
  });

  describe('prefix', () => {
    it('serves the routes of a feature under /api/v1 only', async () => {
      await http().get('/api/v1/widgets?limit=5').expect(200, { limit: 5 });
      await http().get('/widgets?limit=5').expect(404);
    });
  });

  describe('request id', () => {
    it('reuses a valid X-Request-Id from the client', async () => {
      const res = await http()
        .get('/api/v1/widgets?limit=5')
        .set('X-Request-Id', 'client-id-1');

      expect(res.headers['x-request-id']).toBe('client-id-1');
    });

    it('generates one otherwise, and repeats it in the error body', async () => {
      const res = await http()
        .get('/api/v1/widgets/missing')
        .set('X-Request-Id', 'not valid!');

      expect(res.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/);
      expect(res.body.requestId).toBe(res.headers['x-request-id']);
    });
  });

  describe('problem details', () => {
    it('answers a route that does not exist as a problem', async () => {
      const res = await http()
        .get('/api/v1/nope?x=1')
        .set('X-Request-Id', 'req-1')
        .expect(404);

      expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
      expect(res.body).toEqual({
        type: '/problems/not_found',
        title: 'Not Found',
        status: 404,
        detail: 'Cannot GET /api/v1/nope?x=1',
        instance: '/api/v1/nope',
        requestId: 'req-1',
      });
    });

    it('names the error of a feature by its errorCode', async () => {
      const res = await http().get('/api/v1/widgets/missing').expect(404);

      expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
      expect(res.body).toMatchObject({
        type: '/problems/widget_not_found',
        title: 'Not Found',
        detail: 'Widget not found.',
      });
    });

    it.each([
      ['body', () => http().post('/api/v1/widgets').send({ name: '' }), 'name'],
      ['query', () => http().get('/api/v1/widgets?limit=500'), 'limit'],
      [':id', () => http().get('/api/v1/widgets/not-a-uuid'), 'id'],
    ])('lists the validation errors of the %s', async (_input, call, path) => {
      const res = await call().expect(400);

      expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
      expect(res.body).toMatchObject({
        type: '/problems/validation_error',
        errors: [{ path, message: expect.any(String) }],
      });
    });

    it('hides an unexpected error, and logs it with the request id', async () => {
      const res = await http()
        .get('/api/v1/widgets/crash')
        .set('X-Request-Id', 'req-crash')
        .expect(500);

      expect(res.body).toEqual({
        type: '/problems/internal_server_error',
        title: 'Internal Server Error',
        status: 500,
        detail: 'An unexpected error occurred.',
        instance: '/api/v1/widgets/crash',
        requestId: 'req-crash',
      });
      expect(
        logger.assertLogged({
          context: 'ProblemDetailsFilter',
          params: { requestId: 'req-crash' },
        }),
      ).toMatchObject({
        level: 'error',
        error: { message: expect.stringContaining('hunter2') },
      });
    });
  });

  describe('request log', () => {
    // The line is written when the response finishes, just after the client has it.
    const requestLine = (requestId: string) =>
      vi.waitFor(() =>
        logger.assertLogged({ context: 'HTTP', params: { requestId } }),
      );

    it('writes one line per request, with the route pattern and not the path', async () => {
      await http()
        .get(
          '/api/v1/widgets/0198c0de-0000-7000-8000-000000000000?token=secret',
        )
        .set('X-Request-Id', 'req-log')
        .expect(200);

      const line = await requestLine('req-log');
      expect(line.level).toBe('log');
      expect(line.message).toMatch(/^GET \/api\/v1\/widgets\/:id 200 \d+ms$/);
      expect(logger.filter({ params: { requestId: 'req-log' } })).toHaveLength(
        1,
      );
    });

    it('keeps the path of a request no route matched out of the line', async () => {
      await http()
        .get('/invites/secret-code?token=secret')
        .set('X-Request-Id', 'req-log-unmatched')
        .expect(404);

      const line = await requestLine('req-log-unmatched');
      expect(line.message).toMatch(/^GET unmatched 404 \d+ms$/);
    });

    it('names a file served under a mount path by the mount path, cached or not', async () => {
      const { headers } = await http()
        .get('/docs/swagger-ui.css')
        .set('X-Request-Id', 'req-log-static')
        .expect(200);
      await http()
        .get('/docs/swagger-ui.css')
        .set('If-None-Match', headers.etag)
        .set('X-Request-Id', 'req-log-static-cached')
        .expect(304);

      const line = await requestLine('req-log-static');
      const cached = await requestLine('req-log-static-cached');
      expect(line.message).toMatch(/^GET \/docs\/\* 200 \d+ms$/);
      expect(cached.message).toMatch(/^GET \/docs\/\* 304 \d+ms$/);
    });

    it('keeps a file missing under a static mount unmatched', async () => {
      await http()
        .get('/docs/missing.css')
        .set('X-Request-Id', 'req-log-static-missing')
        .expect(404);

      const line = await requestLine('req-log-static-missing');
      expect(line.message).toMatch(/^GET unmatched 404 \d+ms$/);
    });

    it('adds the user id of an authenticated request', async () => {
      const { accessToken } = await signIn(app, 'logged@example.com');
      const { body: user } = await http()
        .get('/api/v1/users/me')
        .auth(accessToken, { type: 'bearer' })
        .set('X-Request-Id', 'req-log-user')
        .expect(200);

      const line = await requestLine('req-log-user');
      expect(line.params).toMatchObject({ userId: user.id });
    });

    it('writes the line of a 5xx at the error level', async () => {
      await http()
        .get('/api/v1/widgets/crash')
        .set('X-Request-Id', 'req-log-crash')
        .expect(500);

      const line = await requestLine('req-log-crash');
      expect(line).toMatchObject({ level: 'error', params: { status: 500 } });
    });
  });

  describe('security headers', () => {
    it('sets the headers of helmet, on an error response too', async () => {
      const res = await http().get('/api/v1/nope').expect(404);

      expect(res.headers).toMatchObject({
        'x-content-type-options': 'nosniff',
        'strict-transport-security': expect.stringContaining('max-age='),
        'content-security-policy':
          expect.stringContaining("default-src 'self'"),
      });
      expect(res.headers).not.toHaveProperty('x-powered-by');
    });
  });

  describe('CORS', () => {
    const fromOrigin = (origin: string) =>
      http().get('/api/v1/widgets?limit=5').set('Origin', origin);

    it('allows a listed origin, and lets it read the request id', async () => {
      const res = await fromOrigin(ALLOWED_ORIGIN).expect(200);

      expect(res.headers['access-control-allow-origin']).toBe(ALLOWED_ORIGIN);
      expect(res.headers['access-control-expose-headers']).toContain(
        'X-Request-Id',
      );
    });

    it('sends no CORS header to another origin', async () => {
      const res = await fromOrigin('https://evil.example.com').expect(200);

      expect(res.headers).not.toHaveProperty('access-control-allow-origin');
    });
  });

  describe('rate limit', () => {
    it('answers 429 with Retry-After past the limit of a route, counting each user apart', async () => {
      const { accessToken: ana } = await signIn(app, 'ana@example.com');
      const { accessToken: bia } = await signIn(app, 'bia@example.com');
      const limited = (token: string) =>
        http().get('/api/v1/widgets/limited').auth(token, { type: 'bearer' });
      await limited(ana).expect(200);
      await limited(ana).expect(200);

      const res = await limited(ana).expect(429);

      expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
      expect(Number(res.headers['retry-after'])).toBeGreaterThan(0);
      expect(res.body).toMatchObject({
        type: '/problems/too_many_requests',
        detail: 'Too many requests.',
      });
      await limited(bia).expect(200);
    });

    it('allows 100 requests a minute by default', async () => {
      const res = await http().get('/api/v1/widgets?limit=5').expect(200);

      expect(res.headers['x-ratelimit-limit']).toBe('100');
      expect(Number(res.headers['x-ratelimit-reset'])).toBeLessThanOrEqual(60);
    });

    // Sent without a body: the limit counts before the validation refuses it.
    it.each([
      ['register', 10, 60],
      ['login', 10, 60],
      ['password/forgot', 5, 600],
      ['email/verification', 3, 600],
    ])(
      'gives POST /auth/%s a limit of %s requests in %s seconds',
      async (route, limit, seconds) => {
        const { accessToken } = await signIn(app, `${limit}-${route}@x.test`);

        const res = await http()
          .post(`/api/v1/auth/${route}`)
          .auth(accessToken, { type: 'bearer' });

        expect(res.headers['x-ratelimit-limit']).toBe(String(limit));
        const reset = Number(res.headers['x-ratelimit-reset']);
        expect(reset).toBeGreaterThan(seconds - 10);
        expect(reset).toBeLessThanOrEqual(seconds);
      },
    );

    it('does not limit the health checks', async () => {
      const res = await http().get('/health').expect(200);

      expect(res.headers).not.toHaveProperty('x-ratelimit-limit');
    });
  });

  describe('OpenAPI', () => {
    it('serves Swagger UI at /docs', async () => {
      const res = await http().get('/docs').expect(200);

      expect(res.headers['content-type']).toMatch(/^text\/html/);
    });

    it('serves the document at /docs-json, with stable operation ids and the problem schema', async () => {
      const { body } = await http().get('/docs-json').expect(200);

      const operation =
        body.paths['/api/v1/organizations/{organizationId}/tasks/{id}'].get;
      expect(operation.operationId).toBe('TasksController_findOne_api_v1');
      expect(operation.responses.default.content).toEqual({
        'application/problem+json': {
          schema: { $ref: '#/components/schemas/ProblemDetails' },
        },
      });
      expect(body.components.schemas.ProblemDetails.required).toEqual([
        'type',
        'title',
        'status',
        'detail',
        'instance',
        'requestId',
      ]);
    });
  });

  describe('with no origin listed and OpenAPI disabled', () => {
    let closed: NestNodeApplication;

    beforeAll(async () => {
      closed = await createTestApp(metadata, {
        http: { openapiEnabled: false },
      });
    });

    afterAll(async () => {
      await closed.close();
    });

    it('sends no CORS header', async () => {
      const res = await request(closed.getHttpServer())
        .get('/api/v1/widgets?limit=5')
        .set('Origin', ALLOWED_ORIGIN)
        .expect(200);

      expect(res.headers).not.toHaveProperty('access-control-allow-origin');
    });

    it.each(['/docs', '/docs-json'])('answers %s with 404', async (path) => {
      await request(closed.getHttpServer()).get(path).expect(404);
    });
  });
});
