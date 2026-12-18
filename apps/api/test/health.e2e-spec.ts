import type { NestNodeApplication } from '@nestjs/platform-node';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import {
  livenessResponseSchema,
  readinessResponseSchema,
} from '../src/health/health-check.schema.js';
import { createTestApp, logs } from './create-test-app.js';
import { testDatabase } from './database/postgres-database.js';

describe('Health (e2e)', () => {
  let app: NestNodeApplication;

  beforeEach(async () => {
    app = await createTestApp({ imports: [AppModule] });
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await app.close();
  });

  const http = () => request(app.getHttpServer());
  const pool = () => testDatabase(app).$client;

  it('GET /health answers 200 without touching the database', async () => {
    const query = vi.spyOn(pool(), 'query');

    const res = await http().get('/health').expect(200);

    expect(res.body).toEqual({
      status: 'ok',
      info: {},
      error: {},
      details: {},
    });
    livenessResponseSchema.parse(res.body);
    expect(res.headers['cache-control']).toContain('no-store');
    expect(query).not.toHaveBeenCalled();
  });

  it('GET /ready answers 200 when the database answers', async () => {
    const res = await http().get('/ready').expect(200);

    expect(res.body).toMatchObject({
      status: 'ok',
      details: { database: { status: 'up' } },
    });
    readinessResponseSchema.parse(res.body);
  });

  it('GET /ready answers a 503 problem when the database is down', async () => {
    vi.spyOn(pool(), 'query').mockRejectedValue(
      new Error('connect ECONNREFUSED 127.0.0.1:5432'),
    );

    const res = await http()
      .get('/ready')
      .set('X-Request-Id', 'req-ready-down')
      .expect(503);

    expect(res.headers['content-type']).toMatch(/^application\/problem\+json/);
    expect(res.body).toMatchObject({
      type: '/problems/service_unavailable',
      status: 503,
    });
    // The cause is for the log, not for whoever calls the probe.
    expect(JSON.stringify(res.body)).not.toContain('ECONNREFUSED');
    // The filter logs the failure, with the request id of the probe.
    const line = await logs(app).waitForLine(
      'req-ready-down',
      (l) => l.context === 'ProblemDetailsFilter',
    );
    expect(line).toMatchObject({ level: 50, status: 503 });
    await http().get('/health').expect(200);
  });

  it('CA-18: GET /ready answers 200 when the database answers and the bucket does not', async () => {
    await app.close();
    // A port where nothing listens.
    app = await createTestApp(
      { imports: [AppModule] },
      { storage: { endpoint: 'http://127.0.0.1:9' } },
    );

    const res = await http().get('/ready').expect(200);

    expect(res.body).toMatchObject({
      status: 'ok',
      details: { database: { status: 'up' } },
    });
    expect(Object.keys(res.body.details)).toEqual(['database']);
  });

  it('writes no request line for the probes, polled every few seconds', async () => {
    await http().get('/health').set('X-Request-Id', 'req-probe').expect(200);
    await http().get('/ready').set('X-Request-Id', 'req-probe').expect(200);
    // A later request's line, so the ones above had time to be written.
    await http().get('/api/v1/nope').set('X-Request-Id', 'req-probe-after');
    await logs(app).waitForLine('req-probe-after');

    expect(logs(app).forRequest('req-probe')).toEqual([]);
  });

  it('documents the success responses, with their schema and example', async () => {
    const { body } = await http().get('/docs-json').expect(200);

    const schema = (path: string) =>
      body.paths[path].get.responses['200'].content['application/json'].schema;

    expect(schema('/health')).toEqual({
      $ref: '#/components/schemas/LivenessResponse',
    });
    expect(schema('/ready')).toEqual({
      $ref: '#/components/schemas/ReadinessResponse',
    });
    expect(body.components.schemas.ReadinessResponse.example).toMatchObject({
      status: 'ok',
      details: { database: { status: 'up' } },
    });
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
