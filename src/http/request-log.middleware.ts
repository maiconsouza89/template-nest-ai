import { Logger } from '@nestjs/common';
import type { NodeRequest, NodeResponse } from '@nestjs/platform-node';
import { OPENAPI_PATH } from './openapi.js';
import { ensureRequestId } from './request-id.middleware.js';

const logger = new Logger('HTTP');

// Mounts whose middleware serves files itself, with no route: the static
// files of Swagger UI. Listed by hand because `baseUrl` is the matched part of
// the URL, not a pattern: a mount with a parameter would put its value in the
// log.
const STATIC_MOUNTS = new Set([OPENAPI_PATH]);

/** `/docs/*` for a file served under a static mount, if one answered. */
function staticMount(req: NodeRequest): string | undefined {
  return STATIC_MOUNTS.has(req.baseUrl) ? `${req.baseUrl}/*` : undefined;
}

// One line per answered request: `error` for a 5xx, `log` for the rest.
export function requestLogMiddleware(
  req: NodeRequest,
  res: NodeResponse,
  next: () => void,
): void {
  const startedAt = performance.now();
  const requestId = ensureRequestId(req, res);

  res.on('finish', () => {
    // The pattern (`/api/v1/organizations/:organizationId`), never the raw path: it can carry secrets.
    const route = req.route?.path ?? staticMount(req) ?? 'unmatched';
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
