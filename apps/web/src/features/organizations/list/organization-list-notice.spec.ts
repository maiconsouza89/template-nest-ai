import { organizationListNoticeOf } from './organization-list-notice';

describe('organizationListNoticeOf', () => {
  it('tells the organization left, by its name', () => {
    expect(
      organizationListNoticeOf({ notice: 'left-organization', name: 'Acme' }),
    ).toBe('Você saiu da Acme');
  });

  it('tells the organization deleted, by its name', () => {
    expect(
      organizationListNoticeOf({
        notice: 'organization-deleted',
        name: 'Acme',
      }),
    ).toBe('Acme foi excluída');
  });

  it.each([['left-organization'], ['organization-deleted']])(
    'tells nothing of %s without the name',
    (notice) => {
      expect(organizationListNoticeOf({ notice })).toBeNull();
      expect(organizationListNoticeOf({ notice, name: '' })).toBeNull();
      expect(
        organizationListNoticeOf({ notice, name: ['Acme', 'Globex'] }),
      ).toBeNull();
    },
  );

  it('tells nothing for another notice, or none', () => {
    expect(
      organizationListNoticeOf({ notice: 'member-removed', name: 'Acme' }),
    ).toBeNull();
    expect(
      organizationListNoticeOf({ notice: 'toString', name: 'Acme' }),
    ).toBeNull();
    expect(
      organizationListNoticeOf({ notice: ['left-organization'], name: 'Acme' }),
    ).toBeNull();
    expect(organizationListNoticeOf({ name: 'Acme' })).toBeNull();
  });
});
