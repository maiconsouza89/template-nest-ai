import { FAKE_ORGANIZATION } from '../../../../test/fake-api';
import { useFakeApi } from '../../../../test/unit-api';
import { listTransferCandidates } from './list-transfer-candidates.api';

describe('listTransferCandidates', () => {
  const fake = useFakeApi();

  it('gives back the members that are not owners, with their names, in the order of their emails', async () => {
    await fake.addMember('caio@example.com', 'admin');
    await fake.addMember('bia@example.com', 'member');
    await fake.addMember('aline@example.com', 'owner');
    await fake.nameAccount('bia@example.com', 'Bia Lima');
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await listTransferCandidates(api, FAKE_ORGANIZATION.id);

    expect(answer).toEqual({
      ok: true,
      candidates: [
        { id: expect.any(String), email: 'bia@example.com', name: 'Bia Lima' },
        { id: expect.any(String), email: 'caio@example.com', name: null },
      ],
    });
  });

  it('CA-28: gives back none when every member is an owner', async () => {
    await fake.addMember('bia@example.com', 'owner');
    const api = fake.client(await fake.signIn('ana@example.com'));

    const answer = await listTransferCandidates(api, FAKE_ORGANIZATION.id);

    expect(answer).toEqual({ ok: true, candidates: [] });
  });

  it('reads a page of 100 members', async () => {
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

    const answer = await listTransferCandidates(api, id);

    // 101 members, ana first: the page of 100 leaves the last one out.
    if (!answer.ok) throw new Error('The members failed.');
    expect(answer.candidates).toHaveLength(99);
  });

  it('answers 401 without a session', async () => {
    const answer = await listTransferCandidates(
      fake.client(),
      FAKE_ORGANIZATION.id,
    );

    expect(answer).toMatchObject({ ok: false, status: 401 });
  });

  it('answers with no status when the API does not answer', async () => {
    const api = fake.client(await fake.signIn('ana@example.com'));
    fake.setState('offline');

    const answer = await listTransferCandidates(api, FAKE_ORGANIZATION.id);

    expect(answer).toEqual({ ok: false });
  });
});
