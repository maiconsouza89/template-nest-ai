import { isForeignKeyViolation } from './foreign-key-violation.js';

const driverError = (code: string, constraint: string) =>
  Object.assign(new Error('driver'), { code, constraint });

describe('isForeignKeyViolation', () => {
  it('finds the violation under the errors it is wrapped in', () => {
    const error = new Error('Failed query', {
      cause: new Error('wrapped', {
        cause: driverError('23503', 'tasks_assignee_membership_fkey'),
      }),
    });

    expect(isForeignKeyViolation(error, 'tasks_assignee_membership_fkey')).toBe(
      true,
    );
  });

  it('ignores a violation of another constraint', () => {
    const error = new Error('Failed query', {
      cause: driverError(
        '23503',
        'tasks_organization_id_organizations_id_fkey',
      ),
    });

    expect(isForeignKeyViolation(error, 'tasks_assignee_membership_fkey')).toBe(
      false,
    );
  });

  it('ignores other database errors', () => {
    const error = new Error('Failed query', {
      cause: driverError('23505', 'tasks_assignee_membership_fkey'),
    });

    expect(isForeignKeyViolation(error, 'tasks_assignee_membership_fkey')).toBe(
      false,
    );
  });

  it('ignores what is not an error', () => {
    expect(isForeignKeyViolation(undefined, 'a_fkey')).toBe(false);
    expect(isForeignKeyViolation('23503', 'a_fkey')).toBe(false);
  });
});
