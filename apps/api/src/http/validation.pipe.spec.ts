import { z } from 'zod';
import { ValidationException, ValidationPipe } from './validation.pipe.js';

describe('ValidationPipe', () => {
  const pipe = new ValidationPipe();

  const credentials = z.object({
    email: z.email(),
    password: z.string().min(12),
  });
  const signUp = z.xor([
    credentials.extend({ organizationName: z.string().trim().min(1) }),
    credentials.extend({ invitationToken: z.string().min(1) }),
  ]);
  const VALID = { email: 'ana@example.com', password: 'correct horse battery' };

  /** The `errors` the pipe answers for `value` as the body of `schema`. */
  async function errorsOf(schema: z.ZodType, value: unknown) {
    const error: unknown = await pipe
      .transform(value, { type: 'body', schema })
      .catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ValidationException);
    return (error as ValidationException).errors.map(({ path }) => path);
  }

  it('reports a field of an object by its path', async () => {
    await expect(
      errorsOf(credentials, { ...VALID, password: 'short' }),
    ).resolves.toEqual(['password']);
  });

  describe('a union no option matched', () => {
    it('reports the option whose fields the body has', async () => {
      await expect(
        errorsOf(signUp, { ...VALID, organizationName: '   ' }),
      ).resolves.toEqual(['organizationName']);
      await expect(
        errorsOf(signUp, { ...VALID, invitationToken: '' }),
      ).resolves.toEqual(['invitationToken']);
    });

    it('reports every option the body is as close to, each issue once', async () => {
      await expect(
        errorsOf(signUp, { ...VALID, password: 'short' }),
      ).resolves.toEqual(['password', 'organizationName', 'invitationToken']);
    });

    it('reports the paths of a nested union from the body', async () => {
      const nested = z.object({ account: signUp });

      await expect(
        errorsOf(nested, { account: { ...VALID, organizationName: '' } }),
      ).resolves.toEqual(['account.organizationName']);
    });
  });

  it('reports the body for a union more than one option matched', async () => {
    await expect(
      errorsOf(signUp, {
        ...VALID,
        organizationName: 'Acme',
        invitationToken: 'token',
      }),
    ).resolves.toEqual(['body']);
  });
});
