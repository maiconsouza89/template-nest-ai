import { Logger } from '@nestjs/common';
import type { NodeRequest, NodeResponse } from '@nestjs/platform-node';
import { ensureRequestId } from './request-id.middleware.js';

const logger = new Logger('HTTP');

// What `route` holds when the request never reached a route handler (unknown
// URL, wrong method, unreadable body). The raw path stays out of the log: it
// can carry ids or secrets, and every distinct one would be a new value.
const UNMATCHED_ROUTE = 'unmatched';

// Responses whose 5xx was answered on purpose.
const expectedFailures = new WeakSet<NodeResponse>();

/** Makes the line of this response a warning, whatever its status. */
export function markExpectedFailure(res: NodeResponse): void {
  expectedFailures.add(res);
}

/**
 * Logs one line per request when its response ends: method, route pattern
 * (`/api/v1/tasks/:id`), status, duration, request id and, when the request
 * was authenticated, the user id.
 *
 * The level follows the outcome: `error` for a 5xx (next to the filter's line
 * with the stack), `warn` for a failure answered on purpose (a failed health
 * check) and for a response that was cut short, `log` otherwise.
 */
export function requestLogMiddleware(
  req: NodeRequest,
  res: NodeResponse,
  next: () => void,
): void {
  const startedAt = performance.now();
  const requestId = ensureRequestId(req, res);

  // `close` fires once per response, whether it finished or not.
  res.once('close', () => {
    const route = req.route?.path ?? UNMATCHED_ROUTE;
    const durationMs = Math.round(performance.now() - startedAt);
    // Cut short: the client left, or the server destroyed the response after
    // a handler failed mid-stream.
    const incomplete = !res.writableFinished;
    // Until the headers go out, `statusCode` is only Node's default 200.
    const status = res.headersSent ? res.statusCode : undefined;
    // Set by the authentication guard, when the request got that far.
    const userId = (req as { user?: { id?: unknown } }).user?.id;

    const message = `${req.method} ${route} ${status ?? 'no response'} ${durationMs}ms`;
    const fields = {
      method: req.method,
      route,
      ...(status !== undefined && { status }),
      durationMs,
      requestId,
      ...((typeof userId === 'string' || typeof userId === 'number') && {
        userId,
      }),
      ...(incomplete && { incomplete }),
    };
    const failed = status !== undefined && status >= 500;
    if (failed && !expectedFailures.has(res)) logger.error(message, fields);
    else if (failed || incomplete) logger.warn(message, fields);
    else logger.log(message, fields);
  });
  next();
}
