import { noticeOf } from './account-notice';

describe('noticeOf', () => {
  it('tells the profile was saved', () => {
    expect(noticeOf({ notice: 'profile-saved' })).toEqual({
      text: 'Perfil salvo',
    });
  });

  it('tells nothing of a notice it does not know, nor without one', () => {
    expect(noticeOf({ notice: 'organization-saved' })).toBeNull();
    expect(noticeOf({ notice: ['profile-saved', 'profile-saved'] })).toBeNull();
    expect(noticeOf({})).toBeNull();
  });
});
