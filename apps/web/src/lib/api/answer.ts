import type { Problem } from './problems';

/**
 * What the API answered a call, as a data file gives it back: the status
 * and the body of a success, the status and the problem of a refusal, or,
 * without `status`, no answer at all.
 */
export type ApiAnswer<Data> =
  | { ok: true; status: number; data: Data }
  | { ok: false; status?: number; problem?: Problem };

/**
 * The answer of a call of the client of the API. Never throws: openapi-fetch
 * gives back a 4xx or 5xx in `error`, but throws when the connection is
 * refused or the request times out, which becomes an answer without
 * `status`. A success with no body, such as a 202, has `data` undefined.
 */
export async function answerOf<Data>(
  request: Promise<{ data?: Data; error?: unknown; response: Response }>,
): Promise<ApiAnswer<Data>> {
  try {
    const { data, error, response } = await request;
    return response.ok
      ? { ok: true, status: response.status, data: data as Data }
      : { ok: false, status: response.status, problem: error as Problem };
  } catch {
    return { ok: false };
  }
}
