import { problem } from '../../../../test/problem';
import { inviteAnswerState } from './invite-answer';

const CARLA = { email: 'carla@example.com', role: 'admin' } as const;

const refused = (code: string, errors?: { path: string; message: string }[]) =>
  problem(code, errors);

describe('inviteAnswerState', () => {
  it('CA-20: tells, under the email, that it is of a member', () => {
    expect(inviteAnswerState(refused('already_member'), CARLA)).toEqual({
      values: CARLA,
      fieldErrors: { email: 'Este email já é de um membro da organização' },
    });
  });

  it('tells the email the API refused, under its field', () => {
    const state = inviteAnswerState(
      refused('validation_error', [{ path: 'email', message: 'Invalid' }]),
      CARLA,
    );

    expect(state).toEqual({
      values: CARLA,
      fieldErrors: { email: 'Informe um email válido' },
    });
  });

  it('tells the email failed, keeping what was typed', () => {
    expect(inviteAnswerState(refused('email_delivery_failed'), CARLA)).toEqual({
      values: CARLA,
      formError: 'Não foi possível enviar o convite. Tente de novo.',
    });
  });

  it('asks for a verified email', () => {
    expect(inviteAnswerState(refused('email_unverified'), CARLA)).toEqual({
      values: CARLA,
      formError: 'Confirme seu email para mudar a organização.',
      unverified: true,
    });
  });

  it('tells the role no longer allows it', () => {
    expect(inviteAnswerState(refused('forbidden'), CARLA)).toMatchObject({
      formError: 'Você não tem mais permissão para isso.',
    });
  });

  it('gives the generic error when the API does not answer', () => {
    expect(inviteAnswerState(undefined, CARLA)).toEqual({
      values: CARLA,
      formError: 'Algo deu errado. Tente de novo.',
    });
  });
});
