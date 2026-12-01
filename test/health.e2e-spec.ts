import { getDrizzleToken } from '@nestjs/drizzle';
import type { NestNodeApplication } from '@nestjs/platform-node';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import type { Database } from '../src/database/database.js';
import { createTestApp } from './create-test-app.js';

describe('Health (e2e)', () => {
  let app: NestNodeApplication;

  beforeEach(async () => {
    app = await createTestApp({ imports: [AppModule] });
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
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
    await http().get('/health').expect(200);
  });

  it('answers 503 on both probes while it waits to shut down', async () => {
    vi.stubEnv('SHUTDOWN_DELAY_MS', '300');
    const closing = await createTestApp({ imports: [AppModule] });
    const server = closing.getHttpServer();
    await request(server).get('/health').expect(200);

    // What the shutdown hooks do when the process receives the signal. The
    // signal is accepted at runtime but missing from the declared type.
    const close: (signal: string) => Promise<void> =
      closing.close.bind(closing);
    const closed = close('SIGTERM');
    try {
      await request(server).get('/health').expect(503);
      await request(server).get('/ready').expect(503);
    } finally {
      await closed;
    }
  });

  it('serves the probes outside /api/v1', async () => {
    await http().get('/api/v1/health').expect(404);
    await http().get('/api/v1/ready').expect(404);
  });

  it('keeps idle connections open for KEEP_ALIVE_TIMEOUT_MS', async () => {
    const server = app.getHttpServer();
    expect(server.keepAliveTimeout).toBe(65_000);
    expect(server.headersTimeout).toBeGreaterThan(server.keepAliveTimeout);

    const tuned = await createTestApp({}, { keepAliveTimeoutMs: 120_000 });
    try {
      expect(tuned.getHttpServer().keepAliveTimeout).toBe(120_000);
    } finally {
      await tuned.close();
    }
  });
});
