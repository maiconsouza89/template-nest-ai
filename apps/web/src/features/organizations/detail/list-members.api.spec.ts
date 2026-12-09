import { FAKE_ORGANIZATION } from '../../../../test/fake-api';
import { useFakeApi } from '../../../../test/unit-api';
import { listMembers } from './list-members.api';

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
    const second = await listMembers(api, organizationId, nextCursor!);

    expect(items).toHaveLength(20);
    expect(nextCursor).toBe(items[19].userId);
    expect(second).toMatchObject({ ok: true, data: { nextCursor: null } });
    if (!second.ok) throw new Error('The second page failed.');
    expect(second.data.items).toHaveLength(1);
    expect(items.map((member) => member.email)).not.toContain(
      second.data.items[0].email,
    );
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
});
