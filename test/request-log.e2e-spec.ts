import {
  type CanActivate,
  Controller,
  type ExecutionContext,
  Get,
  Injectable,
  ServiceUnavailableException,
  UseGuards,
} from '@nestjs/common';
import type { NestNodeApplication } from '@nestjs/platform-node';
import { CapturingLogger } from '@nestjs/testing';
import request from 'supertest';
import { ExpectedUnavailableException } from '../src/http/expected-unavailable.exception.js';
import { createTestApp } from './create-test-app.js';

// Stands in for the authentication guard: it leaves the user on the request.
@Injectable()
class SignedInGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    context.switchToHttp().getRequest().user = { id: 'user-1' };
    return true;
  }
}

let slowRequests = 0;

@Controller('widgets')
class WidgetsController {
  @Get('broken')
  broken(): never {
    throw new Error('boom');
  }

  @Get('unavailable')
  unavailable(): never {
    throw new ServiceUnavailableException('Provider down');
  }

  @Get('draining')
  draining(): never {
    throw new ExpectedUnavailableException();
  }

  // Never answers: the test drops the connection instead.
  @Get('slow')
  slow() {
    slowRequests += 1;
    return new Promise(() => undefined);
  }

  @Get(':id')
  findOne() {
    return { ok: true };
  }

  @Get(':id/private')
  @UseGuards(SignedInGuard)
  findPrivate() {
    return { ok: true };
  }
}

describe('Request log (e2e)', () => {
  let app: NestNodeApplication;
  const logger = new CapturingLogger();

  // The line is written when the response closes, just after the client has it.
  const requestLine = () =>
    vi.waitFor(() => logger.assertLogged({ context: 'HTTP' }));

  beforeAll(async () => {
    app = await createTestApp({ controllers: [WidgetsController] });
    await app.listen(0, '127.0.0.1');
    app.useLogger(logger);
  });

  beforeEach(() => {
    logger.clear();
  });

  afterAll(async () => {
    await app.close();
  });

  it('logs the route pattern, not the id or the query string', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/widgets/42?token=secret')
      .set('X-Request-Id', 'req-1')
      .expect(200);

    const line = await requestLine();
    expect(line.level).toBe('log');
    expect(line.message).toMatch(/^GET \/api\/v1\/widgets\/:id 200 \d+ms$/);
    expect(line.params).toEqual({
      method: 'GET',
      route: '/api/v1/widgets/:id',
      status: 200,
      durationMs: expect.any(Number),
      requestId: 'req-1',
    });
  });

  it('adds the user id of an authenticated request', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/widgets/42/private')
      .expect(200);

    expect((await requestLine()).params).toMatchObject({
      route: '/api/v1/widgets/:id/private',
      userId: 'user-1',
    });
  });

  it('keeps the path of a request no route matched out of the line', async () => {
    await request(app.getHttpServer())
      .get('/invites/secret-code?token=secret')
      .expect(404);

    const line = await requestLine();
    expect(line.message).toMatch(/^GET unmatched 404 \d+ms$/);
    expect(line.params).toMatchObject({ route: 'unmatched', status: 404 });
  });

  it('warns, without a status, when the client leaves before the response', async () => {
    const { port } = app.getHttpServer().address() as { port: number };
    const abort = new AbortController();
    const pending = fetch(`http://127.0.0.1:${port}/api/v1/widgets/slow`, {
      signal: abort.signal,
    }).catch(() => undefined);
    await vi.waitFor(() => expect(slowRequests).toBe(1));
    abort.abort();
    await pending;

    const line = await requestLine();
    expect(line.level).toBe('warn');
    expect(line.message).toMatch(
      /^GET \/api\/v1\/widgets\/slow no response \d+ms$/,
    );
    expect(line.params).toMatchObject({ incomplete: true });
    expect(line.params).not.toHaveProperty('status');
  });

  it('logs a 5xx at the error level, with the request id of the stack line', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/widgets/broken')
      .expect(500);
    const requestId = response.headers['x-request-id'];

    const line = await requestLine();
    expect(line.level).toBe('error');
    expect(line.params).toMatchObject({ status: 500, requestId });
    expect(
      logger.assertLogged({ context: 'ProblemDetailsFilter' }),
    ).toMatchObject({
      params: { requestId, status: 500 },
      error: { message: 'boom' },
    });
  });

  it('logs an expected 503 as one warning, with no error line', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/widgets/draining')
      .expect(503);

    const line = await requestLine();
    expect(line.level).toBe('warn');
    expect(
      logger.entries.filter((log) => log.context === 'ProblemDetailsFilter'),
    ).toEqual([]);
  });

  it('logs any other 503 as the error it is', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/widgets/unavailable')
      .expect(503);

    const line = await requestLine();
    expect(line.level).toBe('error');
    expect(
      logger.assertLogged({ context: 'ProblemDetailsFilter' }),
    ).toMatchObject({ level: 'error', error: { message: 'Provider down' } });
  });
});
