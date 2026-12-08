import { type ApiClient, createApiClient } from '@/lib/api/client';
import {
  FAKE_ACCOUNTS,
  type FakeApiState,
  type FakeAuthReport,
  type FakeEmail,
  startFakeApi,
  type FakeApi,
} from './fake-api';

/**
 * The fake API for the specs of the data files (`*.api.ts`): started once
 * for the file, with the `API_URL` pointing at it, and back to its first
 * state before each test. Call it at the top of the `describe`.
 */
export function useFakeApi() {
  let api: FakeApi;

  /** Calls the fake API, its routes under `/__` included, and reads the JSON. */
  async function drive(
    method: string,
    path: string,
    body?: unknown,
  ): Promise<unknown> {
    const response = await fetch(`${api.url}${path}`, {
      method,
      headers: { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    return text === '' ? undefined : JSON.parse(text);
  }

  beforeAll(async () => {
    api = await startFakeApi();
    // Before the first call: the client reads the environment once.
    vi.stubEnv('API_URL', api.url);
    vi.stubEnv('SESSION_SECRET', Buffer.alloc(32, 7).toString('base64'));
  });

  afterAll(async () => {
    vi.unstubAllEnvs();
    await api.close();
  });

  beforeEach(async () => {
    api.setState('ok');
    await drive('DELETE', '/__auth');
  });

  return {
    drive,
    /** A client of the fake API, with the access token, when given. */
    client: (accessToken?: string): ApiClient =>
      createApiClient(
        accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
      ),
    /** What the whole API answers: `offline` drops every connection. */
    setState: (state: FakeApiState) => api.setState(state),
    /** The access token of a login of `email`, an account of the start. */
    signIn: async (email: keyof typeof FAKE_ACCOUNTS): Promise<string> => {
      const tokens = (await drive('POST', '/api/v1/auth/login', {
        email,
        password: FAKE_ACCOUNTS[email],
      })) as { accessToken: string };
      return tokens.accessToken;
    },
    /** The token of a new invitation of Acme to `email`, as a member. */
    invite: async (email: string): Promise<string> => {
      const { token } = (await drive('POST', '/__invitations', { email })) as {
        token: string;
      };
      return token;
    },
    /** The token of the last email of `kind` sent to `to`. */
    lastToken: async (kind: FakeEmail['kind'], to: string): Promise<string> => {
      const { emails } = (await drive('GET', '/__auth')) as FakeAuthReport;
      const email = emails.findLast(
        (sent) => sent.kind === kind && sent.to === to,
      );
      if (!email?.token) throw new Error(`No ${kind} email to ${to}.`);
      return email.token;
    },
  };
}
