import { noticeOf } from './account-notice';

describe('noticeOf', () => {
  it('tells the profile was saved', () => {
    expect(noticeOf({ notice: 'profile-saved' })).toEqual({
      text: 'Perfil salvo',
    });
  });

  it.each([
    ['photo-saved', 'Foto salva'],
    ['photo-removed', 'Foto removida'],
  ])('tells the notice %s of the photo', (notice, text) => {
    expect(noticeOf({ notice })).toEqual({ text });
  });

  it.each([
    ['password-changed', 'Senha alterada'],
    ['session-ended', 'Sessão encerrada'],
    ['other-sessions-ended', 'Outras sessões encerradas'],
  ])('tells the notice %s of the tab Security', (notice, text) => {
    expect(noticeOf({ notice })).toEqual({ text });
  });

  it('tells nothing of a notice it does not know, nor without one', () => {
    expect(noticeOf({ notice: 'organization-saved' })).toBeNull();
    expect(noticeOf({ notice: ['profile-saved', 'profile-saved'] })).toBeNull();
    expect(noticeOf({})).toBeNull();
  });
});
