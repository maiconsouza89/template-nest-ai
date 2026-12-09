import { GENERIC_ERROR } from '@/lib/api/problems';
import { problem } from '../../../test/problem';
import { ORGANIZATION_PROBLEMS, refusedState } from './organization-problems';

describe('refusedState', () => {
  const values = { name: 'Acme Brasil' };
  const messages = {
    name: {
      missing: 'Informe o nome',
      invalid: 'Use um nome de 1 a 100 caracteres',
    },
  };
  const fields = ['name'] as const;

  it('gives the errors of the fields of a validation_error', () => {
    const refused = problem('validation_error', [
      { path: 'name', message: 'Too big' },
    ]);

    expect(refusedState(refused, values, messages, fields)).toEqual({
      values,
      fieldErrors: { name: 'Use um nome de 1 a 100 caracteres' },
    });
  });

  it('asks for a verified email, with the link to the account', () => {
    expect(
      refusedState(problem('email_unverified'), values, messages, fields),
    ).toEqual({
      values,
      formError: 'Confirme seu email para mudar a organização.',
      unverified: true,
    });
  });

  it('takes the texts of the map it is given', () => {
    const problems = {
      ...ORGANIZATION_PROBLEMS,
      email_unverified: 'Confirme seu email para criar uma organização.',
    };

    expect(
      refusedState(
        problem('email_unverified'),
        values,
        messages,
        fields,
        problems,
      ),
    ).toEqual({
      values,
      formError: 'Confirme seu email para criar uma organização.',
      unverified: true,
    });
  });

  it('tells the organization needs another owner', () => {
    expect(
      refusedState(problem('last_owner'), values, messages, fields),
    ).toEqual({ values, formError: ORGANIZATION_PROBLEMS.last_owner });
  });

  it('gives the generic error for a code with no text', () => {
    expect(
      refusedState(problem('unknown_code'), values, messages, fields),
    ).toEqual({ values, formError: GENERIC_ERROR });
  });

  it('gives the error of the form to an action with no field', () => {
    expect(refusedState(problem('forbidden'), {})).toEqual({
      values: {},
      formError: ORGANIZATION_PROBLEMS.forbidden,
    });
  });

  it('gives the generic error when the API did not answer', () => {
    expect(refusedState(undefined, values, messages, fields)).toEqual({
      values,
      formError: GENERIC_ERROR,
    });
  });
});
