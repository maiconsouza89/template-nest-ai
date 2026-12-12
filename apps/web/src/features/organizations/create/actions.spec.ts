import { redirect } from 'next/navigation';
import { organizationCreatedPath } from '@/lib/navigation';
import { syncActiveOrganization } from '@/lib/session/active-organization';
import {
  endRefusedSession,
  getAuthenticatedApi,
} from '@/lib/session/current-user';
import {
  FAKE_ORGANIZATION,
  type FakeAuthReport,
} from '../../../../test/fake-api';
import { useFakeApi } from '../../../../test/unit-api';
import { createOrganizationAction } from './actions';
import { initialCreateState } from './create-form-state';

vi.mock('next/navigation', () => ({ redirect: vi.fn() }));
vi.mock('@/lib/session/active-organization', () => ({
  syncActiveOrganization: vi.fn(),
}));
vi.mock('@/lib/session/current-user', () => ({
  getAuthenticatedApi: vi.fn(),
  endRefusedSession: vi.fn(),
}));

// As Next: the redirect ends the action.
const REDIRECTED = new Error('NEXT_REDIRECT');
const ANA = 'ana@example.com';

const createForm = (name: string) => {
  const form = new FormData();
  form.set('name', name);
  return form;
};

describe('createOrganizationAction', () => {
  const fake = useFakeApi();

  beforeEach(() => {
    vi.mocked(getAuthenticatedApi).mockReset();
    vi.mocked(endRefusedSession).mockReset();
    vi.mocked(syncActiveOrganization).mockReset();
    vi.mocked(redirect)
      .mockReset()
      .mockImplementation(() => {
        throw REDIRECTED;
      });
  });

  it('asks for the name, without calling the API, for a name of spaces', async () => {
    const state = await createOrganizationAction(
      initialCreateState,
      createForm('   '),
    );

    expect(state).toEqual({
      values: { name: '   ' },
      fieldErrors: { name: 'Informe o nome da organização' },
    });
    expect(getAuthenticatedApi).not.toHaveBeenCalled();
  });

  it('goes to the organization created, the active one now, telling it was', async () => {
    vi.mocked(getAuthenticatedApi).mockResolvedValue(
      fake.client(await fake.signIn(ANA)),
    );

    await expect(
      createOrganizationAction(initialCreateState, createForm('Globex')),
    ).rejects.toBe(REDIRECTED);

    const { memberships } = (await fake.drive(
      'GET',
      '/__auth',
    )) as FakeAuthReport;
    const created = memberships.find(
      (member) => member.organizationId !== FAKE_ORGANIZATION.id,
    );
    expect(syncActiveOrganization).toHaveBeenCalledWith(
      created!.organizationId,
    );
    expect(redirect).toHaveBeenCalledWith(
      organizationCreatedPath(created!.organizationId, 'Globex'),
    );
  });

  it('asks for a verified email, with the link to the account', async () => {
    await fake.drive('POST', '/__auth/unverify', { email: ANA });
    vi.mocked(getAuthenticatedApi).mockResolvedValue(
      fake.client(await fake.signIn(ANA)),
    );

    const state = await createOrganizationAction(
      initialCreateState,
      createForm('Globex'),
    );

    expect(state).toEqual({
      values: { name: 'Globex' },
      formError: 'Confirme seu email para criar uma organização.',
      unverified: true,
    });
    expect(syncActiveOrganization).not.toHaveBeenCalled();
    expect(redirect).not.toHaveBeenCalled();
  });

  it('tells the limit with the text every form shares', async () => {
    await fake.drive('POST', '/__organizations/limit');
    vi.mocked(getAuthenticatedApi).mockResolvedValue(
      fake.client(await fake.signIn(ANA)),
    );

    const state = await createOrganizationAction(
      initialCreateState,
      createForm('Globex'),
    );

    expect(state).toEqual({
      values: { name: 'Globex' },
      formError: 'Muitas tentativas. Aguarde um minuto e tente de novo.',
    });
  });

  it('ends the session the API refused', async () => {
    vi.mocked(getAuthenticatedApi).mockResolvedValue(fake.client('ended'));
    vi.mocked(endRefusedSession).mockRejectedValue(REDIRECTED);

    await expect(
      createOrganizationAction(initialCreateState, createForm('Globex')),
    ).rejects.toBe(REDIRECTED);

    expect(endRefusedSession).toHaveBeenCalledWith('/organizations/new');
  });

  it('goes to the login without a session', async () => {
    vi.mocked(getAuthenticatedApi).mockResolvedValue(null);

    await expect(
      createOrganizationAction(initialCreateState, createForm('Globex')),
    ).rejects.toBe(REDIRECTED);

    expect(redirect).toHaveBeenCalledWith('/login?next=%2Forganizations%2Fnew');
  });
});
