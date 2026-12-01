import { Body, Controller, Get, Post, Req } from '@nestjs/common';
import type { NestNodeApplication, NodeRequest } from '@nestjs/platform-node';
import request from 'supertest';
import { createTestApp } from './create-test-app.js';

const ALLOWED = 'https://app.example.com';

@Controller('echo')
class EchoController {
  @Get('ip')
  ip(@Req() req: NodeRequest) {
    return { ip: req.ip };
  }

  @Post()
  echo(@Body() body: { text: string }) {
    return { length: body.text.length };
  }
}

describe('HTTP security (e2e)', () => {
  let app: NestNodeApplication;

  beforeAll(async () => {
    app = await createTestApp(
      { controllers: [EchoController] },
      { corsOrigins: [ALLOWED] },
    );
  });

  afterAll(async () => {
    await app.close();
  });

  const http = () => request(app.getHttpServer());

  describe('security headers', () => {
    it('sets them on a successful response', async () => {
      const res = await http().get('/api/v1/echo/ip').expect(200);
      expect(res.headers).toMatchObject({
        'x-content-type-options': 'nosniff',
        'x-frame-options': 'SAMEORIGIN',
        'strict-transport-security': expect.stringContaining('max-age='),
        'content-security-policy':
          expect.stringContaining("default-src 'self'"),
      });
      expect(res.headers).not.toHaveProperty('x-powered-by');
    });

    it('sets them on an error response', async () => {
      const res = await http().get('/api/v1/nope').expect(404);
      expect(res.headers['x-content-type-options']).toBe('nosniff');
    });
  });

  describe('CORS', () => {
    it('allows a listed origin', async () => {
      const res = await http().get('/api/v1/echo/ip').set('Origin', ALLOWED);
      expect(res.headers['access-control-allow-origin']).toBe(ALLOWED);
    });

    it('answers the preflight of a listed origin', async () => {
      const res = await http()
        .options('/api/v1/echo')
        .set('Origin', ALLOWED)
        .set('Access-Control-Request-Method', 'POST')
        .expect(204);
      expect(res.headers['access-control-allow-origin']).toBe(ALLOWED);
    });

    it('sends no CORS header to another origin', async () => {
      const res = await http()
        .get('/api/v1/echo/ip')
        .set('Origin', 'https://evil.example.com');
      expect(res.headers).not.toHaveProperty('access-control-allow-origin');
    });

    it('exposes the request id and the rate limit headers to browser code', async () => {
      const res = await http().get('/api/v1/echo/ip').set('Origin', ALLOWED);
      expect(res.headers['access-control-expose-headers']).toBe(
        'X-Request-Id,Retry-After,X-RateLimit-Limit,X-RateLimit-Remaining,X-RateLimit-Reset',
      );
    });

    describe('with no origin listed', () => {
      let closed: NestNodeApplication;

      beforeAll(async () => {
        closed = await createTestApp({ controllers: [EchoController] });
      });

      afterAll(async () => {
        await closed.close();
      });

      it('sends no CORS header', async () => {
        const res = await request(closed.getHttpServer())
          .get('/api/v1/echo/ip')
          .set('Origin', ALLOWED);
        expect(res.headers).not.toHaveProperty('access-control-allow-origin');
        expect(res.headers).not.toHaveProperty('vary');
      });

      it('does not answer a preflight', async () => {
        const res = await request(closed.getHttpServer())
          .options('/api/v1/echo')
          .set('Origin', ALLOWED)
          .set('Access-Control-Request-Method', 'POST')
          .expect(404);
        expect(res.headers).not.toHaveProperty('access-control-allow-methods');
      });
    });
  });

  describe('body limit', () => {
    it('accepts a body under 100 kB', async () => {
      await http()
        .post('/api/v1/echo')
        .send({ text: 'a'.repeat(90_000) })
        .expect(201, { length: 90_000 });
    });

    it('answers a body over 100 kB with a 413 problem', async () => {
      const res = await http()
        .post('/api/v1/echo')
        .send({ text: 'a'.repeat(110_000) })
        .expect(413);
      expect(res.headers['content-type']).toMatch(
        /^application\/problem\+json/,
      );
      expect(res.body).toMatchObject({
        type: '/problems/payload_too_large',
        title: 'Payload Too Large',
        status: 413,
      });
    });
  });

  describe('trusted proxies', () => {
    const forwarded = (target: NestNodeApplication) =>
      request(target.getHttpServer())
        .get('/api/v1/echo/ip')
        .set('X-Forwarded-For', '203.0.113.7');

    it('ignores X-Forwarded-For by default', async () => {
      const res = await forwarded(app).expect(200);
      expect(res.body.ip).not.toBe('203.0.113.7');
    });

    describe('with loopback trusted', () => {
      let proxied: NestNodeApplication;

      beforeAll(async () => {
        proxied = await createTestApp(
          { controllers: [EchoController] },
          { trustProxy: ['loopback'] },
        );
      });

      afterAll(async () => {
        await proxied.close();
      });

      it('reads the client address from X-Forwarded-For', async () => {
        await forwarded(proxied).expect(200, { ip: '203.0.113.7' });
      });
    });
  });
});
