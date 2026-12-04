import { STATUS_CODES } from 'node:http';
import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { NodeRequest, NodeResponse } from '@nestjs/platform-node';
import type { ProblemDetails } from './problem-details.schema.js';
import { ensureRequestId } from './request-id.middleware.js';
import { ValidationException } from './validation.pipe.js';

// Answers every error as `application/problem+json`: an `HttpException` by its
// `errorCode` or else by its status, anything else as a generic 500.
@Catch()
export class ProblemDetailsFilter implements ExceptionFilter {
  private readonly logger = new Logger(ProblemDetailsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const req = http.getRequest<NodeRequest>();
    const res = http.getResponse<NodeResponse>();
    const known = exception instanceof HttpException;
    const status = known
      ? exception.getStatus()
      : HttpStatus.INTERNAL_SERVER_ERROR;

    if (status >= 500) {
      // Pino serializes `err` with its `cause` chain. The request id comes
      // from the request's logger.
      this.logger.error(
        { err: exception, status },
        `Request failed with ${status}`,
      );
    }

    const code = known
      ? (exception.errorCode ??
        HttpStatus[status]?.toLowerCase() ??
        'http_error')
      : 'internal_server_error';
    const body: ProblemDetails = {
      type: `/problems/${code}`,
      title: STATUS_CODES[status] ?? 'Error',
      status,
      detail: known ? exception.message : 'An unexpected error occurred.',
      instance: req.originalUrl.split('?', 1)[0],
      // The middleware has not run when the router rejects the URL itself.
      requestId: ensureRequestId(req, res),
      errors:
        exception instanceof ValidationException ? exception.errors : undefined,
    };
    res.status(status).type('application/problem+json').json(body);
  }
}
