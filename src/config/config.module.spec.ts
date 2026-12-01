import type { ConfigType } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import type { appConfig as AppConfig } from './app.config.js';

// The module validates the environment when its file is evaluated, so each
// test stubs the environment first and imports a fresh copy.
async function compile() {
  vi.resetModules();
  const { AppConfigModule } = await import('./config.module.js');
  const { appConfig } = await import('./app.config.js');
  const moduleRef = await Test.createTestingModule({
    imports: [AppConfigModule],
  }).compile();
  return moduleRef.get<ConfigType<typeof AppConfig>>(appConfig.KEY);
}

describe('AppConfigModule', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('exposes the validated environment as a typed namespace', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('PORT', '8080');

    await expect(compile()).resolves.toEqual({
      nodeEnv: 'production',
      port: 8080,
    });
  });

  it('stops the boot naming the invalid variable', async () => {
    vi.stubEnv('PORT', 'not-a-port');

    await expect(compile()).rejects.toThrow(/Config validation error:\nPORT: /);
  });
});
