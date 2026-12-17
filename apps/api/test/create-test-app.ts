import type { INestApplicationContext, ModuleMetadata } from '@nestjs/common';
import { PasswordHasher, SessionService } from '@nestjs/authentication';
import { InMemoryMailTransport, MailTransport } from '@nestjs/mail';
import { Test } from '@nestjs/testing';
import type { NestNodeApplication } from '@nestjs/platform-node';
import { ThrottlerGuard } from '@nestjs/throttler';
import { type HttpConfig, httpConfig } from '../src/config/http.config.js';
import {
  type StorageConfig,
  storageConfig,
} from '../src/config/storage.config.js';
import { configureApp, createHttpAdapter } from '../src/configure-app.js';
import { LOG_DESTINATION } from '../src/http/logging.module.js';
import { UsersService } from '../src/users/users.service.js';
import { useTestDatabase } from './database/postgres-database.js';
import { testStorageConfig } from './storage/test-storage.js';

export interface TestAppOptions {
  http?: Partial<HttpConfig>;
  rateLimit?: boolean;
  storage?: Partial<StorageConfig>;
}

/** The `Content-Type` of every error response. */
export const PROBLEM_JSON = /^application\/problem\+json/;

/**
 * Builds an initialized app the way `main.ts` does, on the database of the
 * test file and the bucket of the test run. Mail goes to memory (`mailbox(app)`), log lines too
 * (`logs(app)`, shared by the apps of the file), and the rate limit is off
 * unless `rateLimit` is set. `http` and `storage` replace values of their
 * namespaces.
 */
export async function createTestApp(
  metadata: ModuleMetadata,
  { http = {}, rateLimit = false, storage = {} }: TestAppOptions = {},
): Promise<NestNodeApplication> {
  const config = { ...httpConfig(), ...http };
  const builder = useTestDatabase(Test.createTestingModule(metadata))
    .overrideProvider(MailTransport)
    .useValue(new InMemoryMailTransport())
    // The real cost is ~0.3 s and 128 MiB per hash.
    .overrideProvider(PasswordHasher)
    .useValue(new PasswordHasher({ logN: 10 }))
    // So a provider that injects the namespace sees what the pipeline sees.
    .overrideProvider(httpConfig.KEY)
    .useValue(config)
    .overrideProvider(LOG_DESTINATION)
    .useValue(logCapture)
    // The bucket of the RustFS container of the test run.
    .overrideProvider(storageConfig.KEY)
    .useValue({ ...testStorageConfig(), ...storage });
  // A suite makes more requests from one address than a client may.
  if (!rateLimit) {
    builder
      .overrideProvider(ThrottlerGuard)
      .useValue({ canActivate: () => true });
  }
  const moduleFixture = await builder.compile();
  const app = moduleFixture.createNestApplication<NestNodeApplication>(
    createHttpAdapter(config),
  );
  configureApp(app, config);
  await app.init();
  return app;
}

/**
 * The emails the app sent, oldest first in `mails`. `assertSent({ to })`
 * returns the latest match and `link()` on it finds a link in the body. The
 * mailbox lives as long as the app: call `mailbox(app).clear()` in
 * `beforeEach` when a suite shares one app, or a test can match the mail of
 * an earlier one.
 */
export function mailbox(app: INestApplicationContext): InMemoryMailTransport {
  return app.get<InMemoryMailTransport>(MailTransport, { strict: false });
}

/** A log line as Pino writes it. */
type LogLine = Record<string, unknown> & { level: number; msg?: string };

/** Keeps the JSON lines the app logs, parsed, oldest first. */
export class LogCapture {
  readonly lines: LogLine[] = [];

  write(line: string): void {
    this.lines.push(JSON.parse(line) as LogLine);
  }

  /** The lines written for a request, by its `X-Request-Id`. */
  forRequest(requestId: string): LogLine[] {
    return this.lines.filter((line) => line.reqId === requestId);
  }

  /**
   * The first line of a request that matches. A line is written when the
   * response finishes, just after the client has it, so this waits for it.
   */
  waitForLine(
    requestId: string,
    match: (line: LogLine) => boolean = isRequestLine,
  ): Promise<LogLine> {
    return vi.waitFor(() => {
      const line = this.forRequest(requestId).find(match);
      if (!line) throw new Error(`No matching line for ${requestId}`);
      return line;
    });
  }
}

const isRequestLine = (line: LogLine) => 'responseTime' in line;

// One per test file: `nestjs-pino` builds its logger once per process, so
// every app of a file writes to the destination of the first. Find a line by
// its request id.
const logCapture = new LogCapture();

/** The log lines of the apps of the test file, by request id. */
export function logs(_app: INestApplicationContext): LogCapture {
  return logCapture;
}

/**
 * A new session of `userId`, as the `Cookie` header the web sends back:
 * `__Host-sid=<token>`.
 */
export async function sessionCookie(
  app: INestApplicationContext,
  userId: string,
): Promise<string> {
  const { cookie } = await app
    .get(SessionService, { strict: false })
    .create(userId);
  // The `Set-Cookie` value, without its attributes.
  return cookie.split(';')[0]!;
}

/**
 * The session cookie a response sets, as the web keeps it: without its
 * attributes.
 */
export function cookieOf(res: { headers: Record<string, unknown> }): string {
  const setCookie = [res.headers['set-cookie'] ?? []].flat() as string[];
  const session = setCookie.find((line) => line.startsWith('__Host-sid='));
  if (!session) throw new Error('No session cookie in the response.');
  return session.split(';')[0]!;
}

// An account and its session, without the cost of the sign-up and login
// routes. `cookie` goes in the `Cookie` header. Without `name`, the account
// has none, as one from before names.
export async function signIn(
  app: INestApplicationContext,
  email: string,
  { verified = true, name }: { verified?: boolean; name?: string } = {},
): Promise<{ cookie: string; userId: string }> {
  const users = app.get(UsersService, { strict: false });
  const user = await users.create({ email, passwordHash: 'hash', name });
  if (verified) await users.markEmailVerified(user.id, email);
  return { cookie: await sessionCookie(app, user.id), userId: user.id };
}
