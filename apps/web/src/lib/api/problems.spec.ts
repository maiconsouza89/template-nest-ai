import { problem } from '../../../test/problem';
import {
  GENERIC_ERROR,
  GENERIC_FIELD_ERROR,
  problemCode,
  problemFieldErrors,
  problemMessage,
} from './problems';

describe('problemCode', () => {
  it('reads the code from the type', () => {
    expect(problemCode(problem('invalid_credentials'))).toBe(
      'invalid_credentials',
    );
  });

  it('is undefined without a problem or with another kind of type', () => {
    expect(problemCode(undefined)).toBeUndefined();
    expect(
      problemCode({ ...problem('x'), type: 'about:blank' }),
    ).toBeUndefined();
  });

  it('is undefined for an error body that is not a problem', () => {
    expect(problemCode('<html>Bad Gateway</html>' as never)).toBeUndefined();
    expect(problemCode({ error: 'Not found' } as never)).toBeUndefined();
  });
});

describe('problemMessage', () => {
  it('has a text for the codes every form shares', () => {
    expect(problemMessage(problem('too_many_requests'))).toBe(
      'Muitas tentativas. Aguarde um minuto e tente de novo.',
    );
  });

  it('prefers the text the caller has for the code', () => {
    const messages = {
      invalid_credentials: 'Email ou senha incorretos.',
      too_many_requests: 'Devagar.',
    };

    expect(problemMessage(problem('invalid_credentials'), messages)).toBe(
      'Email ou senha incorretos.',
    );
    expect(problemMessage(problem('too_many_requests'), messages)).toBe(
      'Devagar.',
    );
  });

  it('is generic for a code with no text', () => {
    expect(problemMessage(problem('internal_server_error'))).toBe(
      GENERIC_ERROR,
    );
  });

  it.each([['constructor'], ['__proto__'], ['toString']])(
    'is generic for the code %s, which only objects have',
    (code) => {
      expect(problemMessage(problem(code), { known: 'Conhecido.' })).toBe(
        GENERIC_ERROR,
      );
    },
  );

  it('is generic without a problem, as when the API is down', () => {
    expect(problemMessage(undefined)).toBe(GENERIC_ERROR);
  });

  it('never repeats the detail of the API', () => {
    expect(problemMessage(problem('not_found'))).not.toContain('English');
  });
});

describe('problemFieldErrors', () => {
  const fields = ['email', 'password'] as const;
  const messages = { email: 'Informe um email válido' };

  it('turns each invalid field into its message', () => {
    const invalid = problem('validation_error', [
      { path: 'email', message: 'Invalid email address' },
      { path: 'password', message: 'Too big' },
    ]);

    expect(problemFieldErrors(invalid, messages, fields)).toEqual({
      email: 'Informe um email válido',
      password: GENERIC_FIELD_ERROR,
    });
  });

  it('leaves out a path that is not a field of the form', () => {
    const invalid = problem('validation_error', [
      { path: 'email', message: 'Invalid email address' },
      { path: 'address.city', message: 'Required' },
    ]);

    expect(problemFieldErrors(invalid, messages, fields)).toEqual({
      email: 'Informe um email válido',
    });
  });

  it('is null when no error is of a field of the form', () => {
    const invalid = problem('validation_error', [
      { path: 'other', message: 'Required' },
    ]);

    expect(problemFieldErrors(invalid, messages, fields)).toBeNull();
    expect(
      problemFieldErrors(problem('validation_error'), messages, fields),
    ).toBeNull();
  });

  it('is null for any other problem', () => {
    expect(
      problemFieldErrors(problem('invalid_credentials'), messages, fields),
    ).toBeNull();
    expect(problemFieldErrors(undefined, messages, fields)).toBeNull();
  });
});
