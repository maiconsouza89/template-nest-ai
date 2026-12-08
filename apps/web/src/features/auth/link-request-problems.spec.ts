import { problemMessage } from '@/lib/api/problems';
import { problem } from '../../../test/problem';
import {
  isRefusedLinkToken,
  LINK_REQUEST_PROBLEMS,
} from './link-request-problems';

describe('the messages of the problems of asking for a link', () => {
  it('has its own text for too_many_requests', () => {
    expect(
      problemMessage(problem('too_many_requests'), LINK_REQUEST_PROBLEMS),
    ).toBe('Aguarde alguns minutos para pedir outro link.');
  });
});

describe('isRefusedLinkToken', () => {
  const invalid = (path: string) =>
    problem('validation_error', [{ path, message: 'Invalid.' }]);

  it('takes the code of a token the API does not take', () => {
    expect(
      isRefusedLinkToken(
        problem('invalid_password_reset_token'),
        'invalid_password_reset_token',
      ),
    ).toBe(true);
  });

  it('takes a 400 on the field of the token', () => {
    expect(isRefusedLinkToken(invalid('token'), 'invalid_token')).toBe(true);
    expect(
      isRefusedLinkToken(
        invalid('invitationToken'),
        'invalid_token',
        'invitationToken',
      ),
    ).toBe(true);
  });

  it('leaves out a 400 on another field, another code and no answer', () => {
    expect(isRefusedLinkToken(invalid('password'), 'invalid_token')).toBe(
      false,
    );
    expect(
      isRefusedLinkToken(problem('too_many_requests'), 'invalid_token'),
    ).toBe(false);
    expect(isRefusedLinkToken(undefined, 'invalid_token')).toBe(false);
  });
});
