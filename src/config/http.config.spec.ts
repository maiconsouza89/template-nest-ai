describe('httpConfig', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each([
    ['development', undefined, true],
    ['production', undefined, false],
    ['production', 'true', true],
    ['development', 'false', false],
  ])(
    'with NODE_ENV=%s and OPENAPI_ENABLED=%s, openapiEnabled is %s',
    async (nodeEnv, openapiEnabled, expected) => {
      vi.stubEnv('NODE_ENV', nodeEnv);
      vi.stubEnv('OPENAPI_ENABLED', openapiEnabled);
      // The environment is parsed once per process: load a fresh copy.
      vi.resetModules();
      const { httpConfig } = await import('./http.config.js');

      expect(httpConfig().openapiEnabled).toBe(expected);
    },
  );
});
