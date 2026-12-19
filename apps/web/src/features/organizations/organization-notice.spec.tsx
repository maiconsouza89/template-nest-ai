import { GENERIC_ERROR } from '@/lib/api/problems';
import { noticeOf } from './organization-notice';

const BIA = 'bia@example.com';
const CARLA = 'carla@example.com';

describe('noticeOf', () => {
  it('tells a member was removed', () => {
    expect(noticeOf({ notice: 'member-removed', email: BIA })).toEqual({
      variant: 'success',
      text: `${BIA} foi removido da organização`,
      params: ['notice', 'email'],
    });
  });

  it('tells nothing of a removal without the email', () => {
    expect(noticeOf({ notice: 'member-removed' })).toBeNull();
  });

  it('tells the action was refused, by the code of the problem', () => {
    expect(
      noticeOf({ notice: 'action-refused', problem: 'last_owner' }),
    ).toEqual({
      variant: 'error',
      text: 'A organização precisa de outro proprietário. Promova outro membro antes.',
      unverified: false,
    });
  });

  it('tells which member is no longer in the organization', () => {
    expect(
      noticeOf({
        notice: 'action-refused',
        problem: 'member_not_found',
        email: BIA,
      }),
    ).toMatchObject({ text: `${BIA} não está mais na organização.` });
  });

  it('links to the account when the email is not verified', () => {
    expect(
      noticeOf({ notice: 'action-refused', problem: 'email_unverified' }),
    ).toEqual({
      variant: 'error',
      text: 'Confirme seu email para mudar a organização.',
      unverified: true,
    });
  });

  it('tells the text every form shares for its code', () => {
    expect(
      noticeOf({ notice: 'action-refused', problem: 'too_many_requests' }),
    ).toMatchObject({
      text: 'Muitas tentativas. Aguarde um minuto e tente de novo.',
    });
  });

  it.each([['unknown_code'], ['constructor'], [undefined]])(
    'tells the generic error for the code %s',
    (problem) => {
      expect(noticeOf({ notice: 'action-refused', problem })).toMatchObject({
        variant: 'error',
        text: GENERIC_ERROR,
      });
    },
  );

  it('tells the role of a member was changed', () => {
    expect(noticeOf({ notice: 'role-changed', email: BIA })).toEqual({
      variant: 'success',
      text: `Papel de ${BIA} alterado`,
      params: ['notice', 'email'],
    });
  });

  it('tells nothing of a change of role without the email', () => {
    expect(noticeOf({ notice: 'role-changed' })).toBeNull();
  });

  it('tells an invitation was cancelled', () => {
    expect(noticeOf({ notice: 'invitation-cancelled', email: CARLA })).toEqual({
      variant: 'success',
      text: `Convite para ${CARLA} cancelado`,
      params: ['notice', 'email'],
    });
  });

  it('tells nothing of a cancel without the email', () => {
    expect(noticeOf({ notice: 'invitation-cancelled' })).toBeNull();
  });

  it('tells the invitation no longer exists', () => {
    expect(
      noticeOf({
        notice: 'action-refused',
        problem: 'invitation_not_found',
        email: CARLA,
      }),
    ).toMatchObject({ variant: 'error', text: 'O convite não existe mais.' });
  });

  it('tells the organization of the name was created', () => {
    expect(
      noticeOf({ notice: 'organization-created', name: 'Globex' }),
    ).toEqual({
      variant: 'success',
      text: 'Organização Globex criada',
      params: ['notice', 'name'],
    });
  });

  it('tells nothing of a creation without the name', () => {
    expect(noticeOf({ notice: 'organization-created' })).toBeNull();
  });

  it('tells the organization was saved', () => {
    expect(noticeOf({ notice: 'organization-saved' })).toEqual({
      variant: 'success',
      text: 'Organização salva',
      params: ['notice'],
    });
  });

  it.each([
    ['logo-saved', 'Logo salvo'],
    ['logo-removed', 'Logo removido'],
  ])('tells the %s of the logo', (notice, text) => {
    expect(noticeOf({ notice })).toEqual({
      variant: 'success',
      text,
      params: ['notice'],
    });
  });

  it('CA-27: tells to whom the ownership was transferred', () => {
    expect(noticeOf({ notice: 'ownership-transferred', email: CARLA })).toEqual(
      {
        variant: 'success',
        text: `A propriedade foi transferida para ${CARLA}`,
        params: ['notice', 'email'],
      },
    );
  });

  it('tells nothing of a transfer without the email', () => {
    expect(noticeOf({ notice: 'ownership-transferred' })).toBeNull();
  });

  it('tells the member is already an owner', () => {
    expect(
      noticeOf({
        notice: 'action-refused',
        problem: 'already_owner',
        email: BIA,
      }),
    ).toMatchObject({
      variant: 'error',
      text: 'Este membro já é proprietário da organização.',
    });
  });

  it('CA-19: tells to whom the invitation was sent', () => {
    expect(noticeOf({ notice: 'invitation-sent', email: CARLA })).toEqual({
      variant: 'success',
      text: `Convite enviado para ${CARLA}`,
      params: ['notice', 'email'],
    });
  });

  it('tells nothing of an invitation sent without the email', () => {
    expect(noticeOf({ notice: 'invitation-sent' })).toBeNull();
  });

  it('CA-23: tells to whom the invitation was sent again', () => {
    expect(noticeOf({ notice: 'invitation-resent', email: CARLA })).toEqual({
      variant: 'success',
      text: `Convite reenviado para ${CARLA}`,
      params: ['notice', 'email'],
    });
  });

  it('tells nothing of an invitation sent again without the email', () => {
    expect(noticeOf({ notice: 'invitation-resent' })).toBeNull();
  });

  it('tells nothing without a notice it knows', () => {
    expect(noticeOf({})).toBeNull();
    expect(noticeOf({ notice: 'other' })).toBeNull();
  });
});
