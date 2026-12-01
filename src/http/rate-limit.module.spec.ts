import { Logger } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import type { appConfig } from '../config/app.config.js';
import type { httpConfig } from '../config/http.config.js';
import { RateLimitModule } from './rate-limit.module.js';

describe('RateLimitModule', () => {
  const boot = (nodeEnv: string, trustProxy: boolean | string[]) =>
    new RateLimitModule(
      { nodeEnv } as ConfigType<typeof appConfig>,
      { trustProxy } as ConfigType<typeof httpConfig>,
    ).onModuleInit();
  let warn: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    warn = vi.spyOn(Logger.prototype, 'warn').mockReturnValue();
  });

  afterEach(() => {
    warn.mockRestore();
  });

  it('warns in production when no proxy is trusted', () => {
    boot('production', false);

    expect(warn).toHaveBeenCalledExactlyOnceWith(
      expect.stringContaining('TRUST_PROXY'),
    );
  });

  it.each([
    ['production', true],
    ['production', ['loopback']],
    ['development', false],
    ['test', false],
  ] as const)(
    'says nothing with NODE_ENV=%s and TRUST_PROXY=%o',
    (env, proxy) => {
      boot(env, proxy as boolean | string[]);

      expect(warn).not.toHaveBeenCalled();
    },
  );
});
