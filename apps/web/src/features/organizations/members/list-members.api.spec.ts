import { FAKE_ORGANIZATION, memberCursor } from '../../../../test/fake-api';
import { useFakeApi } from '../../../../test/unit-api';
import { listMembers } from './list-members.api';

const CREATED_EARLY = '2026-12-01T12:00:00.000Z';
const CREATED_LATE = '2026-12-02T12:00:00.000Z';

describe('listMembers', () => {
  const fake = useFakeApi();

  /** An organization of ana, the owner, and 20 members with no account. */
  async function createLargeOrganization(): Promise<string> {
    const { id } = (await fake.drive('POST', '/__organizations', {
      name: 'Acme',
      members: [
        { email: 'ana@example.com', role: 'owner' },
        ...Array.from({ length: 20 }, (_, index) => ({
          email: `membro-${index + 1}@example.com`,
          role: 'member',
        })),
      ],
    })) as { id: string };
    return id;
  }

  it('gives back the first page of the members', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await listMembers(api, FAKE_ORGANIZATION.id);

    expect(answer).toMatchObject({
      ok: true,
      data: {
        items: [
          {
            email: 'ana@example.com',
            role: 'owner',
            joinedAt: '2026-12-01T12:00:00.000Z',
          },
        ],
        nextCursor: null,
      },
    });
  });

  it('gives back 20 members, and the page after the cursor', async () => {
    const organizationId = await createLargeOrganization();
    const api = fake.client(await fake.signIn('ana@example.com'));

    const first = await listMembers(api, organizationId);
    if (!first.ok) throw new Error('The first page failed.');
    const { items, nextCursor } = first.data;
    const second = await listMembers(api, organizationId, {
      cursor: nextCursor!,
    });

    expect(items).toHaveLength(20);
    expect(nextCursor).toBe(memberCursor(items[19]));
    expect(second).toMatchObject({ ok: true, data: { nextCursor: null } });
    if (!second.ok) throw new Error('The second page failed.');
    expect(second.data.items).toHaveLength(1);
    expect(items.map((member) => member.email)).not.toContain(
      second.data.items[0].email,
    );
  });

  it('gives back the members in the order they joined', async () => {
    const { id } = (await fake.drive('POST', '/__organizations', {
      name: 'Acme',
      members: [
        { email: 'zeca@example.com', role: 'member', joinedAt: CREATED_LATE },
        { email: 'ana@example.com', role: 'owner', joinedAt: CREATED_EARLY },
      ],
    })) as { id: string };
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await listMembers(api, id);

    expect(answer).toMatchObject({
      ok: true,
      data: {
        items: [{ email: 'ana@example.com' }, { email: 'zeca@example.com' }],
      },
    });
  });

  it('gives back only the members with the search in the email', async () => {
    const { id } = (await fake.drive('POST', '/__organizations', {
      name: 'Acme',
      members: [
        { email: 'ana@example.com', role: 'owner' },
        { email: 'bianca@example.com', role: 'member' },
        { email: 'caio@example.com', role: 'member' },
      ],
    })) as { id: string };
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await listMembers(api, id, { q: 'BIA' });

    expect(answer).toMatchObject({
      ok: true,
      data: { items: [{ email: 'bianca@example.com' }], nextCursor: null },
    });
  });

  it('answers 404 for an organization the account is not a member of', async () => {
    const api = fake.client(await fake.signIn('bia@example.com'));

    const answer = await listMembers(api, FAKE_ORGANIZATION.id);

    expect(answer).toMatchObject({
      ok: false,
      status: 404,
      problem: { type: '/problems/organization_not_found' },
    });
  });

  it('answers 401 without a session', async () => {
    const answer = await listMembers(fake.client(), FAKE_ORGANIZATION.id);

    expect(answer).toMatchObject({ ok: false, status: 401 });
  });

  it('answers with no status when the API does not answer', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));
    fake.setState('offline');

    const answer = await listMembers(api, FAKE_ORGANIZATION.id);

    expect(answer).toEqual({ ok: false });
  });

  it('gives back the photo the fake gives an account, null for the others (05-web-avatar)', async () => {
    await fake.addMember('bia@example.com', 'member');
    await fake.setPhoto('ana@example.com', fake.imageUrl('ana'));
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await listMembers(api, FAKE_ORGANIZATION.id);

    expect(answer.ok && answer.data.items).toEqual([
      expect.objectContaining({
        email: 'ana@example.com',
        photoUrl: fake.imageUrl('ana'),
      }),
      expect.objectContaining({ email: 'bia@example.com', photoUrl: null }),
    ]);
  });
});
