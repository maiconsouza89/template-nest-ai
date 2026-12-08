import { problemMessage } from '@/lib/api/problems';
import { problem } from '../../../../test/problem';
import { REGISTER_PROBLEMS } from './register-problems';

describe('the messages of the problems of the sign-up', () => {
  it('has a text for email_already_registered', () => {
    expect(
      problemMessage(problem('email_already_registered'), REGISTER_PROBLEMS),
    ).toBe('Já existe uma conta com este email.');
  });

  it('keeps the shared text of too_many_requests where a flow has none', () => {
    expect(
      problemMessage(problem('too_many_requests'), REGISTER_PROBLEMS),
    ).toBe('Muitas tentativas. Aguarde um minuto e tente de novo.');
  });
});
