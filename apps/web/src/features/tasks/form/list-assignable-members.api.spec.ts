import { FAKE_ORGANIZATION } from '../../../../test/fake-api';
import { useFakeApi } from '../../../../test/unit-api';
import { listAssignableMembers } from './list-assignable-members.api';

describe('listAssignableMembers', () => {
  const fake = useFakeApi();

  it('gives back the members, with their names, in the order of their emails', async () => {
    await fake.addMember('bia@example.com', 'member');
    await fake.addMember('aline@example.com', 'member');
    await fake.nameAccount('ana@example.com', 'Ana Souza');
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await listAssignableMembers(api, FAKE_ORGANIZATION.id);

    expect(answer).toEqual({
      ok: true,
      members: [
        { id: expect.any(String), email: 'aline@example.com', name: null },
        { id: expect.any(String), email: 'ana@example.com', name: 'Ana Souza' },
        { id: expect.any(String), email: 'bia@example.com', name: null },
      ],
    });
  });

  it('gives back up to 100 members, a page of 100', async () => {
    const { id } = (await fake.drive('POST', '/__organizations', {
      name: 'Globex',
      members: [
        { email: 'ana@example.com', role: 'owner' },
        ...Array.from({ length: 100 }, (_, index) => ({
          email: `membro-${String(index + 1).padStart(3, '0')}@example.com`,
          role: 'member',
        })),
      ],
    })) as { id: string };
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await listAssignableMembers(api, id);

    // 101 members: the page of 100 leaves one out, past the default 20.
    if (!answer.ok) throw new Error('The members failed.');
    expect(answer.members).toHaveLength(100);
  });

  it('answers 401 without a session', async () => {
    const answer = await listAssignableMembers(
      fake.client(),
      FAKE_ORGANIZATION.id,
    );

    expect(answer).toMatchObject({ ok: false, status: 401 });
  });

  it('answers with no status when the API does not answer', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));
    fake.setState('offline');

    const answer = await listAssignableMembers(api, FAKE_ORGANIZATION.id);

    expect(answer).toEqual({ ok: false });
  });
});
