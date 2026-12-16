import {
  MAX_MEMBER_SEARCH,
  memberSearchOf,
  membersPath,
} from './member-list-query';

const ACME = '0198c0de-0000-7000-8000-000000000010';

describe('memberSearchOf', () => {
  it('gives the search of the URL, trimmed', () => {
    expect(memberSearchOf({ q: '  bia ' })).toBe('bia');
  });

  it('cuts the search to the characters the API takes', () => {
    expect(memberSearchOf({ q: 'a'.repeat(250) })).toBe(
      'a'.repeat(MAX_MEMBER_SEARCH),
    );
  });

  it.each([
    ['no search', {}],
    ['a blank search', { q: '   ' }],
    ['an empty search', { q: '' }],
    ['a search repeated', { q: ['bia', 'caio'] }],
  ])('gives none for %s', (_, query) => {
    expect(memberSearchOf(query)).toBeUndefined();
  });

  it('leaves the cursor of an old link out', () => {
    expect(memberSearchOf({ membersCursor: 'abc', cursor: 'def' })).toBe(
      undefined,
    );
  });
});

describe('membersPath', () => {
  it('is the tab Members, without a search', () => {
    expect(membersPath(ACME)).toBe(`/organizations/${ACME}/members`);
  });

  it('carries the search, encoded', () => {
    expect(membersPath(ACME, 'bia silva')).toBe(
      `/organizations/${ACME}/members?q=bia+silva`,
    );
  });
});
