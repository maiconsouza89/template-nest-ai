import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { GENERIC_ERROR } from '@/lib/api/problems';
import { actionRefusedPath, organizationTabPath } from '@/lib/navigation';
import { problem } from '../../../test/problem';
import {
  ORGANIZATION_PROBLEMS,
  redirectIfForbidden,
  redirectToArea,
  refusedState,
} from './organization-problems';

vi.mock('next/cache', () => ({ refresh: vi.fn() }));
vi.mock('next/navigation', () => ({ redirect: vi.fn() }));

const ORGANIZATION_ID = '0198c0de-0000-7000-8000-000000000010';

describe('redirectToArea', () => {
  beforeEach(() => {
    vi.mocked(refresh).mockClear();
    vi.mocked(redirect).mockClear();
  });

  it('renders the area again, then goes to the path', () => {
    const members = organizationTabPath(ORGANIZATION_ID, 'members');

    redirectToArea(members);

    expect(refresh).toHaveBeenCalled();
    expect(redirect).toHaveBeenCalledWith(members);
    expect(vi.mocked(refresh).mock.invocationCallOrder[0]).toBeLessThan(
      vi.mocked(redirect).mock.invocationCallOrder[0],
    );
  });

  it('goes, for a forbidden, to the refusal in the tab General', () => {
    redirectIfForbidden(ORGANIZATION_ID, problem('forbidden'));

    expect(refresh).toHaveBeenCalled();
    expect(redirect).toHaveBeenCalledWith(
      actionRefusedPath(ORGANIZATION_ID, 'general', 'forbidden'),
    );
  });

  it('does nothing for another refusal', () => {
    redirectIfForbidden(ORGANIZATION_ID, problem('last_owner'));

    expect(redirect).not.toHaveBeenCalled();
  });
});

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

  it('tells the member is already an owner', () => {
    expect(refusedState(problem('already_owner'), {})).toEqual({
      values: {},
      formError: 'Este membro já é proprietário da organização.',
    });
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
