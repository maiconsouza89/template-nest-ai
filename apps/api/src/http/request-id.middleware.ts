import { randomUUID } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';

const REQUEST_ID_HEADER = 'X-Request-Id';

// The id lands in logs and response headers, so a client value is reused only
// when it is short and made of safe characters.
const VALID_REQUEST_ID = /^[\w.-]{1,128}$/;

/**
 * Returns the request's id, setting `X-Request-Id` on the response the first
 * time: the client's id when valid, a new UUID otherwise.
 */
export function ensureRequestId(
  req: IncomingMessage,
  res: ServerResponse,
): string {
  const current = res.getHeader(REQUEST_ID_HEADER);
  if (typeof current === 'string') return current;

  const incoming = req.headers['x-request-id'];
  const id =
    typeof incoming === 'string' && VALID_REQUEST_ID.test(incoming)
      ? incoming
      : randomUUID();
  if (!res.headersSent) res.setHeader(REQUEST_ID_HEADER, id);
  return id;
}

/**
 * Assigns the request id before guards and pipes run, so that responses they
 * refuse carry it too. `req.id` is the id the request logger uses.
 */
export function requestIdMiddleware(
  req: IncomingMessage,
  res: ServerResponse,
  next: () => void,
): void {
  req.id = ensureRequestId(req, res);
  next();
}
