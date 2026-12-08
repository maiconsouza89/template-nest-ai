import type { Problem } from '@/lib/api/problems';

/** A problem of the API of `code`, for the specs of its messages. */
export const problem = (code: string, errors?: Problem['errors']): Problem => ({
  type: `/problems/${code}`,
  title: 'Title',
  status: 400,
  detail: 'A detail in English.',
  instance: '/api/v1/auth',
  requestId: 'request-id',
  errors,
});
