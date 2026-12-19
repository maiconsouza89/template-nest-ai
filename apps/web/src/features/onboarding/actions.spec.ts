import { cookies } from 'next/headers';
import {
  type ActiveOrganization,
  readActiveOrganization,
} from '@/lib/session/active-organization';
import {
  GETTING_STARTED_CLOSED_COOKIE,
  GETTING_STARTED_CLOSED_COOKIE_MAX_AGE,
  SESSION_COOKIE_OPTIONS,
} from '@/lib/session/cookie';
import { endRefusedSession } from '@/lib/session/current-user';
import { DEFAULT_NEXT } from '@/lib/session/safe-next';
import { closeGettingStartedAction } from './actions';

vi.mock('next/headers', () => ({ cookies: vi.fn() }));
vi.mock('@/lib/session/active-organization', () => ({
  readActiveOrganization: vi.fn(),
}));
vi.mock('@/lib/session/current-user', () => ({
  endRefusedSession: vi.fn(),
}));

// As Next: ending the session ends the action.
const REDIRECTED = new Error('NEXT_REDIRECT');

const id = (n: number) =>
  `0198c0de-0000-7000-8000-${n.toString().padStart(12, '0')}`;

const ACME: ActiveOrganization = {
  id: id(10),
  name: 'Acme',
  logoUrl: null,
  role: 'owner',
};
const PESSOAL: ActiveOrganization = {
  id: id(11),
  name: 'Pessoal',
  logoUrl: null,
  role: 'admin',
};

const closeForm = (organizationId: string) => {
  const form = new FormData();
  form.set('organizationId', organizationId);
  return form;
};

describe('closeGettingStartedAction', () => {
  const set = vi.fn();
  let closed: string | undefined;

  beforeEach(() => {
    set.mockReset();
    closed = undefined;
    vi.mocked(cookies).mockResolvedValue({
      get: (name: string) =>
        name === GETTING_STARTED_CLOSED_COOKIE && closed !== undefined
          ? { name, value: closed }
          : undefined,
      set,
    } as unknown as Awaited<ReturnType<typeof cookies>>);
    vi.mocked(endRefusedSession).mockReset().mockRejectedValue(REDIRECTED);
    vi.mocked(readActiveOrganization)
      .mockReset()
      .mockResolvedValue({
        status: 'active',
        organization: ACME,
        organizations: [ACME, PESSOAL],
      });
  });

  it('closes the card in an organization the account owns, keeping the ones closed before', async () => {
    closed = id(1);

    await closeGettingStartedAction(closeForm(ACME.id));

    expect(set).toHaveBeenCalledWith(
      GETTING_STARTED_CLOSED_COOKIE,
      `${id(1)}.${ACME.id}`,
      {
        ...SESSION_COOKIE_OPTIONS,
        maxAge: GETTING_STARTED_CLOSED_COOKIE_MAX_AGE,
      },
    );
  });

  it('closes it also while the account has to choose the active organization', async () => {
    vi.mocked(readActiveOrganization).mockResolvedValue({
      status: 'choose',
      organizations: [ACME, PESSOAL],
    });

    await closeGettingStartedAction(closeForm(ACME.id));

    expect(set).toHaveBeenCalledWith(
      GETTING_STARTED_CLOSED_COOKIE,
      ACME.id,
      expect.anything(),
    );
  });

  it.each([
    ['an organization the account is not the owner of', PESSOAL.id],
    ['an organization the account is not a member of', id(99)],
    ['no organization', ''],
  ])('writes nothing for %s', async (_, organizationId) => {
    await closeGettingStartedAction(closeForm(organizationId));

    expect(set).not.toHaveBeenCalled();
  });

  it.each([{ status: 'unavailable' }, { status: 'none' }] as const)(
    'writes nothing when the organizations are $status',
    async (state) => {
      vi.mocked(readActiveOrganization).mockResolvedValue(state);

      await closeGettingStartedAction(closeForm(ACME.id));

      expect(set).not.toHaveBeenCalled();
    },
  );

  it('ends the session the API refused, writing nothing', async () => {
    vi.mocked(readActiveOrganization).mockResolvedValue({
      status: 'signed-out',
    });

    await expect(closeGettingStartedAction(closeForm(ACME.id))).rejects.toBe(
      REDIRECTED,
    );

    expect(endRefusedSession).toHaveBeenCalledWith(DEFAULT_NEXT);
    expect(set).not.toHaveBeenCalled();
  });
});
