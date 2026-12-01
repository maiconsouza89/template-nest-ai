import { appConfig } from './app.config.js';

describe('appConfig', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each([
    ['development', undefined, 0],
    ['test', undefined, 0],
    ['production', undefined, 5_000],
    ['production', '0', 0],
    ['development', '1500', 1_500],
  ])(
    'with NODE_ENV=%s and SHUTDOWN_DELAY_MS=%s, shutdownDelayMs is %s',
    (nodeEnv, shutdownDelay, expected) => {
      vi.stubEnv('NODE_ENV', nodeEnv);
      vi.stubEnv('SHUTDOWN_DELAY_MS', shutdownDelay);
      expect(appConfig().shutdownDelayMs).toBe(expected);
    },
  );
});
