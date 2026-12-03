import { getDrizzleToken } from '@nestjs/drizzle';
import type { NestNodeApplication } from '@nestjs/platform-node';
import { CapturingLogger } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import type { Database } from '../src/database/database.js';
import { createTestApp } from './create-test-app.js';

describe('Health (e2e)', () => {
  let app: NestNodeApplication;
  const logger = new CapturingLogger();

  beforeEach(async () => {
    app = await createTestApp({ imports: [AppModule] });
    logger.clear();
    app.useLogger(logger);
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await app.close();
  });

  const http = () => request(app.getHttpServer());
  const pool = () =>
    app.get<Database>(getDrizzleToken(), { strict: false }).$client;

  it('GET /health answers 200 without touching the database', async () => {
    const query = vi.spyOn(pool(), 'query');

    const res = await http().get('/health').expect(200);

    expect(res.body).toMatchObject({ status: 'ok' });
    expect(res.headers['cache-control']).toContain('no-store');
    expect(query).not.toHaveBeenCalled();
  });

  it('GET /ready answers 200 when the database answers', async () => {
    const res = await http().get('/ready').expect(200);

    expect(res.body).toMatchObject({
      status: 'ok',
      details: { database: { status: 'up' } },
    });
  });

  it('GET /ready answers a 503 problem when the database is down', async () => {
    vi.spyOn(pool(), 'query').mockRejectedValue(
      new Error('connect ECONNREFUSED 127.0.0.1:5432'),
    );

    const res = await http().get('/ready').expect(503);

    expect(res.headers['content-type']).toMatch(/^application\/problem\+json/);
    expect(res.body).toMatchObject({
      type: '/problems/service_unavailable',
      status: 503,
    });
    // The cause is for the log, not for whoever calls the probe.
    expect(JSON.stringify(res.body)).not.toContain('ECONNREFUSED');
    // The line is written when the response finishes, just after the client has it.
    const line = await vi.waitFor(() =>
      logger.assertLogged({ context: 'HTTP' }),
    );
    expect(line).toMatchObject({
      level: 'error',
      params: { route: '/ready', status: 503 },
    });
    await http().get('/health').expect(200);
  });

  it('serves the probes outside /api/v1', async () => {
    await http().get('/api/v1/health').expect(404);
    await http().get('/api/v1/ready').expect(404);
  });

  it('keeps idle connections open longer than a load balancer does', () => {
    const server = app.getHttpServer();
    expect(server.keepAliveTimeout).toBe(65_000);
    expect(server.headersTimeout).toBeGreaterThan(server.keepAliveTimeout);
  });
});
