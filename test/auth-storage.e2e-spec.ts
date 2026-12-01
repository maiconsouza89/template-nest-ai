import { AppModule } from '../src/app.module.js';
import { DrizzleEmailTokenStore } from '../src/auth/email-token.store.js';
import { DrizzleRefreshTokenStore } from '../src/auth/refresh-token.store.js';
import { createTestApp } from './create-test-app.js';

describe('Token storage in production (e2e)', () => {
  beforeEach(() => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('SHUTDOWN_DELAY_MS', '0');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('boots with the refresh tokens and the email tokens in the database', async () => {
    const app = await createTestApp({ imports: [AppModule] });

    await app.close();
  });

  it('refuses to boot when the refresh tokens would live in memory', async () => {
    // A provider that never registers itself, as if the store were missing.
    const boot = createTestApp({ imports: [AppModule] }, {}, (builder) =>
      builder.overrideProvider(DrizzleRefreshTokenStore).useValue({}),
    );

    await expect(boot).rejects.toThrow(
      /no store is registered for `refreshTokens`.*NODE_ENV is "production"/,
    );
  });

  it('refuses to boot when the email tokens would live in memory', async () => {
    const boot = createTestApp({ imports: [AppModule] }, {}, (builder) =>
      builder.overrideProvider(DrizzleEmailTokenStore).useValue({}),
    );

    await expect(boot).rejects.toThrow(
      /no store is registered for `emailTokens`.*NODE_ENV is "production"/,
    );
  });
});
