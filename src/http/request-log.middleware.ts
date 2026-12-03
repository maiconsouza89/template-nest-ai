import { Logger } from '@nestjs/common';
import type { NodeRequest, NodeResponse } from '@nestjs/platform-node';
import { ensureRequestId } from './request-id.middleware.js';

const logger = new Logger('HTTP');

// One line per answered request: `error` for a 5xx, `log` for the rest.
export function requestLogMiddleware(
  req: NodeRequest,
  res: NodeResponse,
  next: () => void,
): void {
  const startedAt = performance.now();
  const requestId = ensureRequestId(req, res);

  res.on('finish', () => {
    // The pattern (`/api/v1/tasks/:id`), never the raw path: it can carry secrets.
    const route = req.route?.path ?? 'unmatched';
    const status = res.statusCode;
    const durationMs = Math.round(performance.now() - startedAt);
    // Set by the authentication guard, when the request got that far.
    const userId = (req as { user?: { id?: string } }).user?.id;

    const message = `${req.method} ${route} ${status} ${durationMs}ms`;
    const fields = {
      method: req.method,
      route,
      status,
      durationMs,
      requestId,
      ...(userId && { userId }),
    };
    if (status >= 500) logger.error(message, fields);
    else logger.log(message, fields);
  });
  next();
}
