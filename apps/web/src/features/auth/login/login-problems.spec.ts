import { problemMessage } from '@/lib/api/problems';
import { problem } from '../../../../test/problem';
import { LOGIN_PROBLEMS } from './login-problems';

describe('the messages of the problems of the login', () => {
  it('has a text for invalid_credentials', () => {
    expect(problemMessage(problem('invalid_credentials'), LOGIN_PROBLEMS)).toBe(
      'Email ou senha incorretos.',
    );
  });
});
