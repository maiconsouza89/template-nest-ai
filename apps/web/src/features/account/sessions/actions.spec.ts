import { redirect } from 'next/navigation';
import {
  OTHER_SESSIONS_ENDED_PATH,
  SESSION_ENDED_PATH,
} from '@/lib/navigation';
import {
  endRefusedSession,
  getAuthenticatedApi,
} from '@/lib/session/current-user';
import { useFakeApi } from '../../../../test/unit-api';
import { INITIAL_ACCOUNT_DIALOG_STATE } from '../account-dialog-error';
import { endOtherSessionsAction, endSessionAction } from './actions';

vi.mock('next/cache', () => ({ refresh: vi.fn() }));
vi.mock('next/navigation', () => ({ redirect: vi.fn() }));
vi.mock('@/lib/session/current-user', () => ({
  getAuthenticatedApi: vi.fn(),
  endRefusedSession: vi.fn(),
}));

// As Next: the redirect ends the action.
const REDIRECTED = new Error('NEXT_REDIRECT');

const sessionForm = (sessionId: string) => {
  const form = new FormData();
  form.set('sessionId', sessionId);
  return form;
};

describe('the actions of the sessions', () => {
  const fake = useFakeApi();

  beforeEach(() => {
    vi.mocked(redirect)
      .mockReset()
      .mockImplementation(() => {
        throw REDIRECTED;
      });
    vi.mocked(getAuthenticatedApi).mockReset();
    vi.mocked(endRefusedSession).mockReset();
  });

  const signedIn = async () => {
    const token = await fake.signIn('ana@example.com');
    vi.mocked(getAuthenticatedApi).mockResolvedValue(fake.client(token));
    return token;
  };

  describe('endSessionAction', () => {
    it('ends the session and goes to the tab with the notice', async () => {
      await signedIn();
      const id = await fake.openOtherSession('ana@example.com');

      await expect(
        endSessionAction(INITIAL_ACCOUNT_DIALOG_STATE, sessionForm(id)),
      ).rejects.toBe(REDIRECTED);

      expect(redirect).toHaveBeenCalledWith(SESSION_ENDED_PATH);
    });

    it('tells a session that already ended as ended', async () => {
      await signedIn();
      const id = await fake.openOtherSession('ana@example.com');
      await fake.drive('POST', '/__auth/revoke');
      vi.mocked(getAuthenticatedApi).mockResolvedValue(
        fake.client(await fake.signIn('ana@example.com')),
      );

      await expect(
        endSessionAction(INITIAL_ACCOUNT_DIALOG_STATE, sessionForm(id)),
      ).rejects.toBe(REDIRECTED);

      expect(redirect).toHaveBeenCalledWith(SESSION_ENDED_PATH);
    });

    it('keeps another refusal in the dialog', async () => {
      await signedIn();

      const state = await endSessionAction(
        INITIAL_ACCOUNT_DIALOG_STATE,
        sessionForm('not-a-session-id'),
      );

      expect(state).toEqual({ formError: 'Algo deu errado. Tente de novo.' });
      expect(redirect).not.toHaveBeenCalled();
    });

    it.each([
      ['empty', ''],
      ['that leaves its segment', '..'],
    ])(
      'calls nothing for an id %s: it would end the other sessions',
      async (_, sessionId) => {
        await signedIn();
        vi.mocked(getAuthenticatedApi).mockClear();
        await fake.openOtherSession('ana@example.com');

        const state = await endSessionAction(
          INITIAL_ACCOUNT_DIALOG_STATE,
          sessionForm(sessionId),
        );

        expect(state).toEqual({ formError: 'Algo deu errado. Tente de novo.' });
        expect(getAuthenticatedApi).not.toHaveBeenCalled();
      },
    );

    it('ends a session the API refused, back to the tab Security', async () => {
      vi.mocked(getAuthenticatedApi).mockResolvedValue(fake.client());
      const id = await fake.openOtherSession('ana@example.com');

      await endSessionAction(INITIAL_ACCOUNT_DIALOG_STATE, sessionForm(id));

      expect(endRefusedSession).toHaveBeenCalledWith('/account/security');
    });
  });

  describe('endOtherSessionsAction', () => {
    it('ends the other sessions and goes to the tab with the notice', async () => {
      await signedIn();
      await fake.openOtherSession('ana@example.com');

      await expect(endOtherSessionsAction()).rejects.toBe(REDIRECTED);

      expect(redirect).toHaveBeenCalledWith(OTHER_SESSIONS_ENDED_PATH);
    });

    it('keeps the error in the dialog when the API does not answer', async () => {
      await signedIn();
      fake.setState('offline');

      expect(await endOtherSessionsAction()).toEqual({
        formError: 'Algo deu errado. Tente de novo.',
      });
    });

    it('ends a session the API refused, back to the tab Security', async () => {
      vi.mocked(getAuthenticatedApi).mockResolvedValue(fake.client());

      await endOtherSessionsAction();

      expect(endRefusedSession).toHaveBeenCalledWith('/account/security');
    });
  });
});
