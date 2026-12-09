import { cursorsOf } from './organization-cursors';

const MEMBERS = '0198c0de-0000-7000-8000-000000000002';
const INVITATIONS = '0198c0de-0000-7000-8000-000000000003';

const cursorsOfQuery = (query: Record<string, string | string[]>) =>
  cursorsOf(Promise.resolve(query));

describe('cursorsOf', () => {
  it('is empty without a cursor', async () => {
    expect(await cursorsOfQuery({ remove: MEMBERS })).toEqual({});
  });

  it('keeps only the cursor there', async () => {
    expect(await cursorsOfQuery({ invitationsCursor: INVITATIONS })).toEqual({
      invitationsCursor: INVITATIONS,
    });
  });

  it('keeps both cursors, and nothing else', async () => {
    expect(
      await cursorsOfQuery({
        leave: '1',
        membersCursor: MEMBERS,
        invitationsCursor: INVITATIONS,
      }),
    ).toEqual({ membersCursor: MEMBERS, invitationsCursor: INVITATIONS });
  });

  it('drops a cursor that comes many times, or empty', async () => {
    expect(
      await cursorsOfQuery({
        membersCursor: [MEMBERS, INVITATIONS],
        invitationsCursor: '',
      }),
    ).toEqual({});
  });
});
