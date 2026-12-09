import { leftNoticeOf } from './left-notice';

describe('leftNoticeOf', () => {
  it('tells the organization left, by its name', () => {
    expect(leftNoticeOf({ notice: 'left-organization', name: 'Acme' })).toBe(
      'Você saiu da Acme',
    );
  });

  it('tells nothing without the name', () => {
    expect(leftNoticeOf({ notice: 'left-organization' })).toBeNull();
    expect(leftNoticeOf({ notice: 'left-organization', name: '' })).toBeNull();
    expect(
      leftNoticeOf({ notice: 'left-organization', name: ['Acme', 'Globex'] }),
    ).toBeNull();
  });

  it('tells nothing for another notice, or none', () => {
    expect(leftNoticeOf({ notice: 'member-removed', name: 'Acme' })).toBeNull();
    expect(leftNoticeOf({ name: 'Acme' })).toBeNull();
  });
});
