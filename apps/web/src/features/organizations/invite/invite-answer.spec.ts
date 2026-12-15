import { problem } from '../../../../test/problem';
import { inviteAnswerState } from './invite-answer';

const CARLA = { email: 'carla@example.com', role: 'admin' } as const;

const refused = (code: string, errors?: { path: string; message: string }[]) =>
  ({ ok: false, status: 400, problem: problem(code, errors) }) as const;

describe('inviteAnswerState', () => {
  it('tells the invitation was sent, and clears the email', () => {
    const state = inviteAnswerState(
      {
        ok: true,
        status: 201,
        data: {
          id: '0198c0de-0000-7000-9000-000000000100',
          invitedBy: {
            id: '0198c0de-0000-7000-8000-000000000001',
            email: 'ana@example.com',
          },
          expiresAt: '2026-12-16T12:00:00.000Z',
          ...CARLA,
        },
      },
      CARLA,
    );

    expect(state).toEqual({
      values: { email: '', role: 'admin' },
      success: 'Convite enviado para carla@example.com',
    });
  });

  it('tells, under the email, that it is of a member', () => {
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
    expect(inviteAnswerState({ ok: false }, CARLA)).toEqual({
      values: CARLA,
      formError: 'Algo deu errado. Tente de novo.',
    });
  });
});
