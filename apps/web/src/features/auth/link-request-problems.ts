import { type Problem, problemCode } from '@/lib/api/problems';

// Asking for another verification link or for a reset link: the limits of
// those routes are of a few each 10 minutes, not the one by minute. The codes
// every form shares are in `@/lib/api/problems`.
export const LINK_REQUEST_PROBLEMS = {
  too_many_requests: 'Aguarde alguns minutos para pedir outro link.',
};

/**
 * Whether the API refused the token of the link of an email: `code`, for
 * one it does not take, or a 400 on `field`, for a text that is not one.
 * Either way, the link is of no use.
 */
export function isRefusedLinkToken(
  problem: Problem | undefined,
  code: string,
  field = 'token',
): boolean {
  const found = problemCode(problem);
  return (
    found === code ||
    (found === 'validation_error' &&
      !!problem?.errors?.some(({ path }) => path === field))
  );
}
