import { envSchema, validateEnv } from './env.schema.js';

describe('envSchema', () => {
  it('applies the defaults when nothing is set', () => {
    expect(envSchema.parse({})).toEqual({
      NODE_ENV: 'development',
      PORT: 3000,
    });
  });

  it('coerces PORT to a number', () => {
    expect(envSchema.parse({ PORT: '8080' }).PORT).toBe(8080);
  });

  it.each([
    ['PORT', { PORT: 'abc' }],
    ['PORT', { PORT: '70000' }],
    ['NODE_ENV', { NODE_ENV: 'staging' }],
  ])('rejects an invalid %s', (variable, env) => {
    const result = envSchema.safeParse(env);
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].path).toEqual([variable]);
  });
});

describe('validateEnv', () => {
  it('treats an empty variable as not set', () => {
    expect(() => validateEnv({ PORT: '', NODE_ENV: '' })).not.toThrow();
  });

  it('names every invalid variable', () => {
    expect(() => validateEnv({ PORT: 'abc', NODE_ENV: 'staging' })).toThrow(
      /NODE_ENV: .*\nPORT: /,
    );
  });
});
