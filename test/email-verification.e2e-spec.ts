import type { NestNodeApplication } from '@nestjs/platform-node';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { createTestApp, mailbox, PROBLEM_JSON } from './create-test-app.js';

const PASSWORD = 'correct horse battery';
const DAY_MS = 24 * 60 * 60 * 1000;

describe('Email verification (e2e)', () => {
  let app: NestNodeApplication;

  beforeAll(async () => {
    app = await createTestApp({ imports: [AppModule] });
  });

  beforeEach(() => {
    mailbox(app).clear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  afterAll(async () => {
    await app.close();
  });

  const http = () => request(app.getHttpServer());
  const verify = (token: string) =>
    http().post('/api/v1/auth/email/verify').send({ token });
  const resend = (accessToken?: string) => {
    const req = http().post('/api/v1/auth/email/verification');
    return accessToken
      ? req.set('Authorization', `Bearer ${accessToken}`)
      : req;
  };
  const me = (accessToken: string) =>
    http()
      .get('/api/v1/users/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
  /** The link of the latest verification email sent to the address. */
  const sentLink = (email: string): URL =>
    mailbox(app)
      .assertSent({ to: email, template: 'email-verification' })
      .link('/verify-email');
  const sentToken = (email: string): string =>
    sentLink(email).searchParams.get('token')!;
  /** Signs up and signs in; resolves with the access token. */
  const signUp = async (email: string): Promise<string> => {
    await http()
      .post('/api/v1/auth/register')
      .send({ email, password: PASSWORD })
      .expect(201);
    const { body } = await http()
      .post('/api/v1/auth/login')
      .send({ email, password: PASSWORD })
      .expect(200);
    return body.accessToken;
  };
  const expectInvalidToken = (res: request.Response) => {
    expect(res.status).toBe(422);
    expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
    expect(res.body.type).toBe('/problems/invalid_email_verification_token');
  };

  describe('POST /auth/register', () => {
    it('mails a link to the page that verifies the address, with a token', async () => {
      await signUp('ana@example.com');

      const mail = mailbox(app).assertSent({ to: 'ana@example.com' });
      const link = sentLink('ana@example.com');
      expect(mail.subject).toBe('Confirme o seu email');
      expect(mail.text).toContain('vale por 24 h ');
      expect(link.origin + link.pathname).toBe(
        'https://app.example.com/verify-email',
      );
      expect(link.searchParams.get('token')).toMatch(/^[\w-]{20,}$/);
    });

    it('mails nothing when the email already has an account', async () => {
      await signUp('taken@example.com');
      mailbox(app).clear();

      await http()
        .post('/api/v1/auth/register')
        .send({ email: 'taken@example.com', password: PASSWORD })
        .expect(409);

      expect(mailbox(app).mails).toHaveLength(0);
    });
  });

  describe('POST /auth/email/verify', () => {
    it('answers 200 and marks the email verified', async () => {
      const accessToken = await signUp('bia@example.com');
      expect((await me(accessToken)).body.emailVerified).toBe(false);

      const res = await verify(sentToken('bia@example.com')).expect(200);

      expect(res.body).toEqual({ emailVerified: true });
      expect((await me(accessToken)).body.emailVerified).toBe(true);
    });

    it('refuses a token that was already used', async () => {
      await signUp('once@example.com');
      const token = sentToken('once@example.com');
      await verify(token).expect(200);

      expectInvalidToken(await verify(token));
    });

    it('refuses a token after 24 hours', async () => {
      await signUp('late@example.com');
      const token = sentToken('late@example.com');

      vi.useFakeTimers({ toFake: ['Date'], now: Date.now() + DAY_MS + 1000 });

      expectInvalidToken(await verify(token));
    });

    it('accepts a token just before 24 hours', async () => {
      await signUp('intime@example.com');
      const token = sentToken('intime@example.com');

      vi.useFakeTimers({ toFake: ['Date'], now: Date.now() + DAY_MS - 60_000 });

      await verify(token).expect(200);
    });

    it('refuses a token it never issued', async () => {
      expectInvalidToken(await verify('a'.repeat(43)));
      expectInvalidToken(await verify('not a token'));
    });

    it('refuses a body without the token', async () => {
      const res = await http().post('/api/v1/auth/email/verify').send({});

      expect(res.status).toBe(400);
      expect(res.body.type).toBe('/problems/validation_error');
    });

    it('confirms nothing by GET: the token still works afterwards', async () => {
      const accessToken = await signUp('scanner@example.com');
      const token = sentToken('scanner@example.com');

      // What a mail scanner would do with a link to the API.
      await http().get(`/api/v1/auth/email/verify?token=${token}`).expect(404);

      expect((await me(accessToken)).body.emailVerified).toBe(false);
      await verify(token).expect(200);
    });
  });

  describe('POST /auth/email/verification', () => {
    it('answers 202 and mails a new link, which verifies the address', async () => {
      const accessToken = await signUp('again@example.com');
      const first = sentToken('again@example.com');
      mailbox(app).clear();

      const res = await resend(accessToken).expect(202);

      expect(res.body).toEqual({});
      const second = sentToken('again@example.com');
      expect(second).not.toBe(first);
      await verify(second).expect(200);
      expect((await me(accessToken)).body.emailVerified).toBe(true);
    });

    it('makes the links sent before stop working', async () => {
      const accessToken = await signUp('many@example.com');
      const first = sentToken('many@example.com');

      await resend(accessToken).expect(202);

      expectInvalidToken(await verify(first));
      await verify(sentToken('many@example.com')).expect(200);
    });

    it('answers 202 and mails nothing when the email is already verified', async () => {
      const accessToken = await signUp('done@example.com');
      await verify(sentToken('done@example.com')).expect(200);
      mailbox(app).clear();

      await resend(accessToken).expect(202);

      expect(mailbox(app).mails).toHaveLength(0);
    });

    it('answers 401 without an access token, and mails nothing', async () => {
      const res = await resend().expect(401);

      expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
      expect(mailbox(app).mails).toHaveLength(0);
    });
  });
});
