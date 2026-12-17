import { Public } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import {
  Body,
  Controller,
  Get,
  Logger,
  NotFoundException,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import type { NestNodeApplication } from '@nestjs/platform-node';
import { Throttle } from '@nestjs/throttler';
import request from 'supertest';
import { z } from 'zod';
import { AppModule } from '../src/app.module.js';
import {
  createTestApp,
  logs,
  PROBLEM_JSON,
  signIn,
} from './create-test-app.js';

const ALLOWED_ORIGIN = 'https://app.example.com';

// The error a feature declares in its `<feature>.errors.ts`.
class WidgetNotFoundError extends NotFoundException {
  constructor() {
    super('Widget not found.', { errorCode: 'widget_not_found' });
  }
}

@Controller('widgets')
class WidgetsController {
  private readonly logger = new Logger(WidgetsController.name);

  // Logs during the request, as a service would.
  @Public()
  @Get('audit')
  audit() {
    this.logger.log({ widgetId: 'w1' }, 'Widget audited');
    return { ok: true };
  }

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

  const http = () => request(app.getHttpServer());

  beforeAll(async () => {
    app = await createTestApp(metadata, {
      http: { corsOrigins: [ALLOWED_ORIGIN], openapiEnabled: true },
      rateLimit: true,
    });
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
      const line = await logs(app).waitForLine(
        'req-crash',
        (l) => l.context === 'ProblemDetailsFilter',
      );
      expect(line).toMatchObject({
        level: 50,
        status: 500,
        err: { message: expect.stringContaining('hunter2') },
      });
    });
  });

  describe('logs', () => {
    it('writes one line per request, with the request id of the header', async () => {
      await http()
        .get('/api/v1/widgets?limit=5')
        .set('X-Request-Id', 'req-log')
        .expect(200);

      const line = await logs(app).waitForLine('req-log');
      expect(line).toMatchObject({
        level: 30,
        msg: 'request completed',
        reqId: 'req-log',
        req: { method: 'GET', url: '/api/v1/widgets?limit=5' },
        res: { statusCode: 200 },
        responseTime: expect.any(Number),
      });
    });

    it('masks the credentials in the request headers', async () => {
      await http()
        .get('/api/v1/widgets?limit=5')
        .set('Authorization', 'Bearer secret-token')
        .set('Cookie', 'session=secret-cookie')
        .set('X-Request-Id', 'req-log-headers')
        .expect(200);

      const line = await logs(app).waitForLine('req-log-headers');
      expect(line.req).toMatchObject({
        headers: { authorization: '[Redacted]', cookie: '[Redacted]' },
      });
      const written = JSON.stringify(logs(app).lines);
      expect(written).not.toContain('secret-token');
      expect(written).not.toContain('secret-cookie');
    });

    // `nestjs-pino` mounts its middleware under the global prefix and on the
    // paths excluded from it, as it does by default.
    it('writes no request line for a path outside /api that matched nothing', async () => {
      const res = await http()
        .get('/wp-admin')
        .set('X-Request-Id', 'req-log-outside')
        .expect(404);
      await http()
        .get('/api/v1/widgets?limit=1')
        .set('X-Request-Id', 'req-log-outside-after');
      await logs(app).waitForLine('req-log-outside-after');

      expect(res.headers['x-request-id']).toBe('req-log-outside');
      expect(logs(app).forRequest('req-log-outside')).toEqual([]);
    });

    it('writes no request line for Swagger UI', async () => {
      await http()
        .get('/docs/swagger-ui.css')
        .set('X-Request-Id', 'req-log-static')
        .expect(200);
      // A later request's line, so the one above had time to be written.
      await http()
        .get('/api/v1/widgets?limit=1')
        .set('X-Request-Id', 'req-log-after');
      await logs(app).waitForLine('req-log-after');

      expect(logs(app).forRequest('req-log-static')).toEqual([]);
    });

    it('logs a request a guard refuses', async () => {
      await http()
        .get('/api/v1/users/me')
        .set('X-Request-Id', 'req-log-refused')
        .expect(401);

      const line = await logs(app).waitForLine('req-log-refused');
      expect(line).toMatchObject({ res: { statusCode: 401 } });
    });

    it('writes the line of a 5xx after the error of the filter, with the same id', async () => {
      const res = await http()
        .get('/api/v1/widgets/crash')
        .set('X-Request-Id', 'req-log-crash')
        .expect(500);

      const line = await logs(app).waitForLine('req-log-crash');
      expect(line).toMatchObject({
        msg: 'request errored',
        res: { statusCode: 500 },
      });
      const lines = logs(app).forRequest('req-log-crash');
      expect(lines.map((l) => l.context ?? 'request')).toEqual([
        'ProblemDetailsFilter',
        'request',
      ]);
      expect(res.body.requestId).toBe('req-log-crash');
    });

    it('puts the request id on a line a Logger writes during the request', async () => {
      await http()
        .get('/api/v1/widgets/audit')
        .set('X-Request-Id', 'req-log-audit')
        .expect(200);

      const line = await logs(app).waitForLine(
        'req-log-audit',
        (l) => l.msg === 'Widget audited',
      );
      expect(line).toMatchObject({
        level: 30,
        context: 'WidgetsController',
        reqId: 'req-log-audit',
        widgetId: 'w1',
      });
      expect(line).not.toHaveProperty('req');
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
      const { cookie: ana } = await signIn(app, 'ana@example.com');
      const { cookie: bia } = await signIn(app, 'bia@example.com');
      const limited = (token: string) =>
        http().get('/api/v1/widgets/limited').set('Cookie', token);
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
      ['auth/register', 10, 60],
      ['auth/login', 10, 60],
      ['auth/password/forgot', 5, 600],
      ['auth/email/verification', 3, 600],
      ['organizations/invitations/preview', 10, 60],
      ['organizations', 10, 600],
    ])(
      'gives POST /%s a limit of %s requests in %s seconds',
      async (route, limit, seconds) => {
        const { cookie } = await signIn(app, `${limit}-${route}@x.test`);

        const res = await http().post(`/api/v1/${route}`).set('Cookie', cookie);

        expect(res.headers['x-ratelimit-limit']).toBe(String(limit));
        const reset = Number(res.headers['x-ratelimit-reset']);
        expect(reset).toBeGreaterThan(seconds - 10);
        expect(reset).toBeLessThanOrEqual(seconds);
      },
    );

    it('gives PUT /users/me/photo a limit of 10 requests a minute', async () => {
      const { cookie } = await signIn(app, 'photo-limit@x.test');

      // No file: the limit counts before the body is read.
      const res = await http()
        .put('/api/v1/users/me/photo')
        .set('Cookie', cookie);

      expect(res.headers['x-ratelimit-limit']).toBe('10');
      expect(Number(res.headers['x-ratelimit-reset'])).toBeLessThanOrEqual(60);
    });

    it('CA-05: answers 429 to the 11th organization a user creates in 10 minutes', async () => {
      const { cookie } = await signIn(app, 'creator@example.com');
      const create = () =>
        http()
          .post('/api/v1/organizations')
          .set('Cookie', cookie)
          .send({ name: 'Globex' });
      for (let i = 0; i < 10; i++) await create().expect(201);

      const res = await create().expect(429);

      expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
      expect(res.body.type).toBe('/problems/too_many_requests');
    });

    it('answers 429 to an anonymous preview of an invitation past its limit, by IP', async () => {
      const preview = () =>
        http()
          .post('/api/v1/organizations/invitations/preview')
          .send({ token: 'not-a-token' });
      // The calls of this address the other tests made count too.
      const first = await preview().expect(422);
      const remaining = Number(first.headers['x-ratelimit-remaining']);
      for (let i = 0; i < remaining; i++) await preview().expect(422);

      const res = await preview().expect(429);

      expect(res.body.type).toBe('/problems/too_many_requests');
    });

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
