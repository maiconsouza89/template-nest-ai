import { type Problem, problemMessage } from '@/lib/api/problems';
import {
  LOGIN_PROBLEMS,
  REGISTER_PROBLEMS,
  RESEND_VERIFICATION_PROBLEMS,
} from './problem-messages';

const problem = (code: string): Problem => ({
  type: `/problems/${code}`,
  title: 'Title',
  status: 400,
  detail: 'A detail in English.',
  instance: '/api/v1/auth',
  requestId: 'request-id',
});

describe('the messages of the problems of the account flows', () => {
  it.each([
    [LOGIN_PROBLEMS, 'invalid_credentials', 'Email ou senha incorretos.'],
    [
      REGISTER_PROBLEMS,
      'email_already_registered',
      'Já existe uma conta com este email.',
    ],
    [
      RESEND_VERIFICATION_PROBLEMS,
      'too_many_requests',
      'Aguarde alguns minutos para pedir outro link.',
    ],
  ])('has a text for %#: %s', (messages, code, text) => {
    expect(problemMessage(problem(code), messages)).toBe(text);
  });

  it('keeps the shared text of too_many_requests where a flow has none', () => {
    expect(
      problemMessage(problem('too_many_requests'), REGISTER_PROBLEMS),
    ).toBe('Muitas tentativas. Aguarde um minuto e tente de novo.');
  });
});
