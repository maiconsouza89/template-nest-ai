import { Public, TokenService } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { Controller, Get } from '@nestjs/common';
import type { NestNodeApplication } from '@nestjs/platform-node';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { RateLimited } from '../src/http/rate-limit.js';
import { UsersService } from '../src/users/users.service.js';
import {
  createTestApp,
  PROBLEM_JSON,
  withRateLimit,
} from './create-test-app.js';

@Controller('limited')
class LimitedController {
  @Public()
  @Get('open')
  open() {
    return { ok: true };
  }

  @Public()
  @Get('open/other')
  other() {
    return { ok: true };
  }

  @Get('mine')
  @Can.Anyone()
  mine() {
    return { ok: true };
  }

  @Get('tight')
  @Can.Anyone()
  @RateLimited({ limit: 2, ttl: 60_000 })
  tight() {
    return { ok: true };
  }
}

describe('Rate limit (e2e)', () => {
  let app: NestNodeApplication;
  let nextAddress = 0;

  beforeAll(async () => {
    app = await createTestApp(
      { imports: [AppModule], controllers: [LimitedController] },
      // The address of a client is what `X-Forwarded-For` says, so each test
      // can call from an address of its own.
      { trustProxy: true },
      withRateLimit,
    );
  });

  afterAll(async () => {
    await app.close();
  });

  /** An address no other test has used: its counters start at zero. */
  const newAddress = () => {
    nextAddress += 1;
    return `10.1.${Math.floor(nextAddress / 256)}.${nextAddress % 256}`;
  };
  const get = (path: string, address: string, token?: string) => {
    const req = request(app.getHttpServer())
      .get(path)
      .set('X-Forwarded-For', address);
    return token ? req.set('Authorization', `Bearer ${token}`) : req;
  };
  const post = (path: string, address: string, body: object) =>
    request(app.getHttpServer())
      .post(`/api/v1/auth/${path}`)
      .set('X-Forwarded-For', address)
      .send(body);
  const times = async (
    count: number,
    call: () => PromiseLike<{ status: number }>,
  ) => {
    const statuses: number[] = [];
    for (let index = 0; index < count; index += 1) {
      statuses.push((await call()).status);
    }
    return statuses;
  };
  const signedIn = async (email: string): Promise<string> => {
    const user = await app
      .get(UsersService)
      .create({ email, passwordHash: 'hash' });
    return (await app.get(TokenService).issue(user.id)).accessToken;
  };

  describe('the default limit', () => {
    it('answers 429 with Retry-After after 100 requests in a minute, over all the routes', async () => {
      const address = newAddress();
      const half = await times(50, () => get('/api/v1/limited/open', address));
      const rest = await times(50, () =>
        get('/api/v1/limited/open/other', address),
      );
      expect([...half, ...rest]).toEqual(Array(100).fill(200));

      const res = await get('/api/v1/limited/open', address).expect(429);

      expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
      expect(Number(res.headers['retry-after'])).toBeGreaterThan(0);
      expect(Number(res.headers['retry-after'])).toBeLessThanOrEqual(60);
      expect(res.body).toMatchObject({
        type: '/problems/too_many_requests',
        title: 'Too Many Requests',
        status: 429,
        detail: 'Too many requests.',
      });
      // Another address has a counter of its own.
      await get('/api/v1/limited/open', newAddress()).expect(200);
    });

    it('says how many requests are left', async () => {
      const res = await get('/api/v1/limited/open', newAddress()).expect(200);

      expect(res.headers['x-ratelimit-limit']).toBe('100');
      expect(res.headers['x-ratelimit-remaining']).toBe('99');
    });

    it('counts each user apart, wherever they call from', async () => {
      const address = newAddress();
      const ana = await signedIn('ana@example.com');
      const bia = await signedIn('bia@example.com');
      // Ana changes address at every request.
      await times(100, () => get('/api/v1/limited/mine', newAddress(), ana));

      await get('/api/v1/limited/mine', address, ana).expect(429);
      await get('/api/v1/limited/mine', address, bia).expect(200);
      // The address itself, anonymous, has a counter of its own.
      await get('/api/v1/limited/open', address).expect(200);
    });

    it('does not limit the health checks', async () => {
      const address = newAddress();
      await times(101, () => get('/api/v1/limited/open', address));

      const statuses = await times(5, () => get('/health', address));

      expect(statuses).toEqual(Array(5).fill(200));
    });
  });

  describe('a route with a limit of its own', () => {
    it('counts apart from the default limit, per user', async () => {
      const address = newAddress();
      const ana = await signedIn('tight-ana@example.com');
      const bia = await signedIn('tight-bia@example.com');

      const statuses = await times(3, () =>
        get('/api/v1/limited/tight', address, ana),
      );

      expect(statuses).toEqual([200, 200, 429]);
      await get('/api/v1/limited/tight', address, bia).expect(200);
      await get('/api/v1/limited/mine', address, ana).expect(200);
    });

    it.each([
      ['register', { email: 'not-an-email', password: 'x' }, 400],
      ['login', { email: 'ghost@example.com', password: 'wrong' }, 401],
    ])(
      'limits POST /auth/%s to 10 requests a minute per address',
      async (route, body, status) => {
        const address = newAddress();

        const statuses = await times(11, () => post(route, address, body));

        expect(statuses).toEqual([...Array(10).fill(status), 429]);
        const res = await post(route, address, body).expect(429);
        expect(Number(res.headers['retry-after'])).toBeGreaterThan(0);
        expect(res.body.type).toBe('/problems/too_many_requests');
        // Another address, and the other routes of this one, go on.
        await post(route, newAddress(), body).expect(status);
        await get('/api/v1/limited/open', address).expect(200);
      },
    );

    it('limits POST /auth/password/forgot to 5 requests in 10 minutes per address', async () => {
      const address = newAddress();
      const forgot = () =>
        post('password/forgot', address, { email: 'ghost@example.com' });

      const statuses = await times(6, forgot);

      expect(statuses).toEqual([202, 202, 202, 202, 202, 429]);
      const res = await forgot().expect(429);
      expect(Number(res.headers['retry-after'])).toBeGreaterThan(60);
      await post('password/forgot', newAddress(), {
        email: 'ghost@example.com',
      }).expect(202);
    });

    it('limits POST /auth/email/verification to 3 requests in 10 minutes per user', async () => {
      const address = newAddress();
      const token = await signedIn('resend@example.com');
      const resend = () =>
        request(app.getHttpServer())
          .post('/api/v1/auth/email/verification')
          .set('X-Forwarded-For', address)
          .set('Authorization', `Bearer ${token}`);

      const statuses = await times(4, resend);

      expect(statuses).toEqual([202, 202, 202, 429]);
      const res = await resend().expect(429);
      expect(Number(res.headers['retry-after'])).toBeGreaterThan(60);
    });
  });
});
