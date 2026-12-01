import { httpConfig } from './http.config.js';

describe('httpConfig', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each([
    ['development', undefined, true],
    ['test', undefined, true],
    ['production', undefined, false],
    ['production', 'true', true],
    ['development', 'false', false],
  ])(
    'with NODE_ENV=%s and OPENAPI_ENABLED=%s, openapiEnabled is %s',
    (nodeEnv, openapiEnabled, expected) => {
      vi.stubEnv('NODE_ENV', nodeEnv);
      vi.stubEnv('OPENAPI_ENABLED', openapiEnabled);
      expect(httpConfig().openapiEnabled).toBe(expected);
    },
  );
});
