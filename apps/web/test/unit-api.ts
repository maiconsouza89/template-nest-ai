import { type ApiClient, createApiClient } from '@/lib/api/client';
import { apiSessionCookie, sessionOfSetCookie } from '@/lib/api/session-cookie';
import {
  FAKE_ACCOUNTS,
  FAKE_ORGANIZATION,
  type FakeMember,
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
    /** A client of the fake API, with the session of the token, when given. */
    client: (sessionToken?: string): ApiClient =>
      createApiClient(
        sessionToken ? { Cookie: apiSessionCookie(sessionToken) } : undefined,
      ),
    /** What the whole API answers: `offline` drops every connection. */
    setState: (state: FakeApiState) => api.setState(state),
    /** The session token of a login of `email`, an account of the start. */
    signIn: async (email: keyof typeof FAKE_ACCOUNTS): Promise<string> => {
      const { response } = await createApiClient().POST('/api/v1/auth/login', {
        body: { email, password: FAKE_ACCOUNTS[email] },
      });
      const session = sessionOfSetCookie(response.headers.getSetCookie());
      if (!session) throw new Error(`No session for ${email}.`);
      return session.token;
    },
    /** The token of a new invitation of Acme to `email`, as a member. */
    invite: async (email: string): Promise<string> => {
      const { token } = (await drive('POST', '/__invitations', { email })) as {
        token: string;
      };
      return token;
    },
    /** Makes `email` a member of the organization of `organizationId`. */
    addMember: (
      email: string,
      role: FakeMember['role'],
      organizationId: string = FAKE_ORGANIZATION.id,
    ) =>
      drive('POST', `/__organizations/${organizationId}/members`, {
        email,
        role,
      }),
    /** (07-web-pessoas) Gives the account of `email` the name, or none. */
    nameAccount: (email: string, name: string | null) =>
      drive('PATCH', '/__accounts', { email, name }),
    /** (05-web-avatar) Gives the account of `email` the photo, or none. */
    setPhoto: (email: string, photoUrl: string | null) =>
      drive('PATCH', '/__accounts', { email, photoUrl }),
    /** (05-web-avatar) Gives the organization of `name` the logo, or none. */
    setLogo: (name: string, logoUrl: string | null) =>
      drive('PATCH', '/__organizations', { name, logoUrl }),
    /** (05-web-avatar) The URL of an image of the bucket of the fake. */
    imageUrl: (name: string) => `${api.url}/__images/${name}.webp`,
    /**
     * (09-web-seguranca) One more session of `email`, as from another
     * browser: its id.
     */
    openOtherSession: async (
      email: string,
      session: { browser?: string; os?: string; lastActiveAt?: string } = {},
    ): Promise<string> => {
      const { id } = (await drive('POST', '/__sessions', {
        email,
        ...session,
      })) as { id: string };
      return id;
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
