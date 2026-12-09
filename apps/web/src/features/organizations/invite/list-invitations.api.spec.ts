import { FAKE_ORGANIZATION } from '../../../../test/fake-api';
import { useFakeApi } from '../../../../test/unit-api';
import { listInvitations } from './list-invitations.api';

describe('listInvitations', () => {
  const fake = useFakeApi();

  /** Has ana invite `email` to Acme, with `options`. */
  const invite = (email: string, options: Record<string, string> = {}) =>
    fake.drive('POST', '/__invitations', { email, ...options });

  it('gives back the first page of the pending invitations', async () => {
    await invite('carla@example.com', {
      role: 'admin',
      expiresAt: '2099-12-15T12:00:00.000Z',
    });
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await listInvitations(api, FAKE_ORGANIZATION.id);

    expect(answer).toMatchObject({
      ok: true,
      data: {
        items: [
          {
            email: 'carla@example.com',
            role: 'admin',
            expiresAt: '2099-12-15T12:00:00.000Z',
          },
        ],
        nextCursor: null,
      },
    });
  });

  it('leaves out the invitations that expired', async () => {
    await invite('carla@example.com', {
      expiresAt: '2020-01-01T12:00:00.000Z',
    });
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await listInvitations(api, FAKE_ORGANIZATION.id);

    expect(answer).toMatchObject({ ok: true, data: { items: [] } });
  });

  it('gives back 20 invitations, and the page after the cursor', async () => {
    for (let index = 1; index <= 21; index += 1) {
      await invite(`convidado-${index}@example.com`);
    }
    const api = fake.client(await fake.signIn('ana@example.com'));

    const first = await listInvitations(api, FAKE_ORGANIZATION.id);
    if (!first.ok) throw new Error('The first page failed.');
    const { items, nextCursor } = first.data;
    const second = await listInvitations(
      api,
      FAKE_ORGANIZATION.id,
      nextCursor!,
    );

    expect(items).toHaveLength(20);
    expect(nextCursor).toBe(items[19].id);
    expect(second).toMatchObject({
      ok: true,
      data: {
        items: [{ email: 'convidado-21@example.com' }],
        nextCursor: null,
      },
    });
  });

  it('answers 403 to a member', async () => {
    const { id } = (await fake.drive('POST', '/__organizations', {
      name: 'Globex',
      members: [
        { email: 'ana@example.com', role: 'owner' },
        { email: 'bia@example.com', role: 'member' },
      ],
    })) as { id: string };
    const api = fake.client(await fake.signIn('bia@example.com'));

    const answer = await listInvitations(api, id);

    expect(answer).toMatchObject({
      ok: false,
      status: 403,
      problem: { type: '/problems/forbidden' },
    });
  });

  it('answers 404 for an organization the account is not a member of', async () => {
    const api = fake.client(await fake.signIn('bia@example.com'));

    const answer = await listInvitations(api, FAKE_ORGANIZATION.id);

    expect(answer).toMatchObject({
      ok: false,
      status: 404,
      problem: { type: '/problems/organization_not_found' },
    });
  });

  it('answers 401 without a session', async () => {
    const answer = await listInvitations(fake.client(), FAKE_ORGANIZATION.id);

    expect(answer).toMatchObject({ ok: false, status: 401 });
  });

  it('answers with no status when the API does not answer', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));
    fake.setState('offline');

    const answer = await listInvitations(api, FAKE_ORGANIZATION.id);

    expect(answer).toEqual({ ok: false });
  });
});
