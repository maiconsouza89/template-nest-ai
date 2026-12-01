import {
  Body,
  type CanActivate,
  Controller,
  type ExecutionContext,
  Get,
  HttpException,
  Injectable,
  Logger,
  Param,
  Post,
  Query,
  UnauthorizedException,
  UseGuards,
  VERSION_NEUTRAL,
} from '@nestjs/common';
import type { NestNodeApplication } from '@nestjs/platform-node';
import request from 'supertest';
import { z } from 'zod';
import {
  BusinessRuleError,
  ConflictError,
  DomainError,
  ForbiddenError,
  NotFoundError,
} from '../src/http/domain-error.js';
import { createTestApp } from './create-test-app.js';

// One row per category: the error a feature would declare in its
// `<feature>.errors.ts`, and the response it must produce.
const domainErrors = [
  ['not-found', NotFoundError, 404, 'widget_not_found', 'Not Found'],
  ['conflict', ConflictError, 409, 'widget_name_taken', 'Conflict'],
  ['forbidden', ForbiddenError, 403, 'widget_locked', 'Forbidden'],
  [
    'business-rule',
    BusinessRuleError,
    422,
    'widget_limit_reached',
    'Unprocessable Entity',
  ],
] as const;

// The categories are abstract; this gives the route a constructor to extend.
declare class ConcreteDomainError extends DomainError {}

const UUID = /^[0-9a-f-]{36}$/;
const PROBLEM_JSON = /^application\/problem\+json/;

@Injectable()
class DenyGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    context
      .switchToHttp()
      .getResponse()
      .setHeader('WWW-Authenticate', 'Bearer');
    throw new UnauthorizedException('Missing bearer token.');
  }
}

const createWidgetSchema = z.object({
  name: z.string().min(1),
  size: z.object({ width: z.number().positive() }),
});

@Controller({ path: 'status', version: VERSION_NEUTRAL })
class StatusController {
  @Get()
  status() {
    return { ok: true };
  }
}

@Controller('widgets')
class WidgetsController {
  @Post()
  create(@Body({ schema: createWidgetSchema }) body: unknown) {
    return body;
  }

  @Get()
  list(
    @Query({
      schema: z.object({ limit: z.coerce.number().int().min(1).max(100) }),
    })
    query: unknown,
  ) {
    return query;
  }

  @Get('private')
  @UseGuards(DenyGuard)
  private() {}

  @Get('throttled')
  throttled() {
    throw new HttpException('Too many requests.', 429);
  }

  @Get('crash')
  crash() {
    throw new Error('query failed', {
      cause: new Error('database password is hunter2'),
    });
  }

  @Get('domain/:category')
  domain(@Param('category') category: string) {
    const row = domainErrors.find(([name]) => name === category)!;
    const [, Category, , code] = row;
    throw new (class extends (Category as typeof ConcreteDomainError) {})(
      code,
      'Widget rule broken.',
    );
  }

  @Get(':id')
  findOne(@Param('id', { schema: z.uuid() }) id: string) {
    return { id };
  }
}

describe('HTTP pipeline (e2e)', () => {
  let app: NestNodeApplication;

  beforeAll(async () => {
    app = await createTestApp({
      controllers: [WidgetsController, StatusController],
    });
  });

  afterAll(async () => {
    await app.close();
  });

  const http = () => request(app.getHttpServer());

  describe('prefix', () => {
    it('serves business routes under /api/v1 only', async () => {
      await http().get('/api/v1/widgets?limit=5').expect(200, { limit: 5 });
      const res = await http().get('/widgets?limit=5').expect(404);
      expect(res.body.type).toBe('/problems/not_found');
    });

    it('keeps version-neutral controllers out of the prefix', async () => {
      await http().get('/status').expect(200, { ok: true });
    });
  });

  describe('request id', () => {
    it('reuses a valid X-Request-Id from the client', async () => {
      const res = await http()
        .get('/api/v1/widgets?limit=5')
        .set('X-Request-Id', 'client-id-1');
      expect(res.headers['x-request-id']).toBe('client-id-1');
    });

    it('generates one otherwise and repeats it in the error body', async () => {
      const res = await http()
        .get('/api/v1/widgets/domain/not-found')
        .set('X-Request-Id', 'not valid!');
      expect(res.headers['x-request-id']).toMatch(UUID);
      expect(res.body.requestId).toBe(res.headers['x-request-id']);
    });
  });

  describe('problem details', () => {
    it('answers an unknown route as application/problem+json', async () => {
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

    it.each(domainErrors)(
      'maps the %s category to its status',
      async (category, _Category, status, code, title) => {
        const res = await http()
          .get(`/api/v1/widgets/domain/${category}`)
          .expect(status);
        expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
        expect(res.body).toMatchObject({
          type: `/problems/${code}`,
          title,
          status,
          instance: `/api/v1/widgets/domain/${category}`,
        });
        expect(res.body.detail).toEqual(expect.any(String));
      },
    );

    it('lists body validation errors as { path, message }', async () => {
      const res = await http()
        .post('/api/v1/widgets')
        .send({ name: '', size: { width: -1 } })
        .expect(400);
      expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
      expect(res.body).toMatchObject({
        type: '/problems/validation_error',
        title: 'Bad Request',
        status: 400,
        instance: '/api/v1/widgets',
      });
      expect(res.body.errors).toEqual([
        { path: 'name', message: expect.any(String) },
        { path: 'size.width', message: expect.any(String) },
      ]);
    });

    it('names the parameter in query and path validation errors', async () => {
      const query = await http().get('/api/v1/widgets?limit=500').expect(400);
      expect(query.body.errors).toEqual([
        { path: 'limit', message: expect.any(String) },
      ]);

      const param = await http().get('/api/v1/widgets/not-a-uuid').expect(400);
      expect(param.body.errors).toEqual([
        { path: 'id', message: expect.any(String) },
      ]);
    });

    it('names the input when the whole body is invalid', async () => {
      const res = await http().post('/api/v1/widgets').expect(400);
      expect(res.body.errors).toEqual([
        { path: 'body', message: expect.any(String) },
      ]);
    });

    it('answers a malformed URL with a request id', async () => {
      const res = await http()
        .get('/api/v1/widgets/%FF')
        .set('X-Request-Id', 'req-url')
        .expect(400);
      expect(res.headers['x-request-id']).toBe('req-url');
      expect(res.body.requestId).toBe('req-url');
    });

    it('answers malformed JSON as a problem', async () => {
      const res = await http()
        .post('/api/v1/widgets')
        .set('Content-Type', 'application/json')
        .send('{"name":')
        .expect(400);
      expect(res.body).toMatchObject({
        type: '/problems/bad_request',
        status: 400,
      });
    });

    it('keeps WWW-Authenticate set by a guard', async () => {
      const res = await http().get('/api/v1/widgets/private').expect(401);
      expect(res.headers['www-authenticate']).toBe('Bearer');
      expect(res.body).toMatchObject({
        type: '/problems/unauthorized',
        title: 'Unauthorized',
        detail: 'Missing bearer token.',
      });
    });

    it('answers other HTTP exceptions by status', async () => {
      const res = await http().get('/api/v1/widgets/throttled').expect(429);
      expect(res.body).toMatchObject({
        type: '/problems/too_many_requests',
        title: 'Too Many Requests',
      });
    });

    it('hides and logs an unexpected error', async () => {
      const error = vi
        .spyOn(Logger.prototype, 'error')
        .mockImplementation(() => {});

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
      expect(error).toHaveBeenCalledWith(
        'Request failed with 500',
        expect.objectContaining({
          cause: expect.objectContaining({
            message: expect.stringContaining('hunter2'),
          }),
        }),
        { requestId: 'req-crash', status: 500 },
      );
      error.mockRestore();
    });
  });
});
