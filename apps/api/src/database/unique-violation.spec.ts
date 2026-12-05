import { isUniqueViolation } from './unique-violation.js';

const driverError = (code: string, constraint: string) =>
  Object.assign(new Error('driver'), { code, constraint });

describe('isUniqueViolation', () => {
  it('finds the violation under the error Drizzle wraps it in', () => {
    const error = new Error('Failed query', {
      cause: driverError('23505', 'users_email_unique'),
    });

    expect(isUniqueViolation(error, 'users_email_unique')).toBe(true);
  });

  it('ignores a violation of another constraint', () => {
    const error = new Error('Failed query', {
      cause: driverError('23505', 'users_pkey'),
    });

    expect(isUniqueViolation(error, 'users_email_unique')).toBe(false);
  });

  it('ignores other database errors', () => {
    const error = new Error('Failed query', {
      cause: driverError('23514', 'users_email_unique'),
    });

    expect(isUniqueViolation(error, 'users_email_unique')).toBe(false);
  });

  it('ignores what is not an error', () => {
    expect(isUniqueViolation(undefined, 'users_email_unique')).toBe(false);
    expect(isUniqueViolation('23505', 'users_email_unique')).toBe(false);
  });
});
