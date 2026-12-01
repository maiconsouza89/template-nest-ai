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
import {
  BusinessRuleError,
  ConflictError,
  DomainError,
  ForbiddenError,
  NotFoundError,
} from './domain-error.js';
import { ExpectedUnavailableException } from './expected-unavailable.exception.js';
import type { ProblemDetails } from './problem-details.schema.js';
import { ensureRequestId } from './request-id.middleware.js';
import { markExpectedFailure } from './request-log.middleware.js';
import { ValidationException } from './validation.pipe.js';

type Problem = Pick<ProblemDetails, 'status' | 'detail' | 'errors'> & {
  code: string;
};

// A new domain error extends a category, so this list only changes when a
// category is added.
const DOMAIN_ERROR_STATUS = [
  [NotFoundError, HttpStatus.NOT_FOUND],
  [ConflictError, HttpStatus.CONFLICT],
  [ForbiddenError, HttpStatus.FORBIDDEN],
  [BusinessRuleError, HttpStatus.UNPROCESSABLE_ENTITY],
] as const;

/**
 * Answers every error as `application/problem+json`: domain errors by
 * category, Nest's `HttpException`s (validation, guards, throttler) by their
 * `errorCode` or else by status,
 * and anything else as a generic 500. Every 5xx is logged, except an
 * `ExpectedUnavailableException`. Headers already set by the thrower (`WWW-Authenticate`, `Retry-After`) are kept.
 */
@Catch()
export class ProblemDetailsFilter implements ExceptionFilter {
  private readonly logger = new Logger(ProblemDetailsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const req = http.getRequest<NodeRequest>();
    const res = http.getResponse<NodeResponse>();
    // The middleware has not run when the router rejects the URL itself.
    const requestId = ensureRequestId(req, res);

    const { code, status, detail, errors } = this.toProblem(exception);
    if (exception instanceof ExpectedUnavailableException) {
      // Its thrower logged the cause; the request line is a warning.
      markExpectedFailure(res);
    } else if (status >= 500) {
      // The error goes in whole, so the logger keeps its `cause` chain; the
      // request id is a field, to find this line from the request's own. A
      // thrown value that is not an error is a field too, so it is masked.
      const message = `Request failed with ${status}`;
      if (exception instanceof Error) {
        this.logger.error(message, exception, { requestId, status });
      } else {
        this.logger.error(message, { requestId, status, thrown: exception });
      }
    }
    // A handler that failed mid-stream: the status and headers are gone, so
    // the only honest signal left is a broken connection.
    if (res.headersSent) {
      res.destroy();
      return;
    }

    const body: ProblemDetails = {
      type: `/problems/${code}`,
      title: STATUS_CODES[status] ?? 'Error',
      status,
      detail,
      instance: req.originalUrl.split('?', 1)[0],
      requestId,
      errors,
    };

    res.status(status).type('application/problem+json').json(body);
  }

  private toProblem(exception: unknown): Problem {
    if (exception instanceof DomainError) {
      const status = DOMAIN_ERROR_STATUS.find(
        ([category]) => exception instanceof category,
      )?.[1];
      if (status) {
        return { code: exception.code, status, detail: exception.message };
      }
    } else if (exception instanceof ValidationException) {
      return {
        code: 'validation_error',
        status: exception.getStatus(),
        detail: exception.message,
        errors: exception.errors,
      };
    } else if (exception instanceof HttpException) {
      const status = exception.getStatus();
      return {
        // A thrower that names its reason (the authentication guard's
        // `missing_credentials`) is more precise than the status.
        code:
          exception.errorCode ??
          HttpStatus[status]?.toLowerCase() ??
          'http_error',
        status,
        detail: httpExceptionDetail(exception),
      };
    }

    return {
      code: 'internal_server_error',
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      detail: 'An unexpected error occurred.',
    };
  }
}

function httpExceptionDetail(exception: HttpException): string {
  const response = exception.getResponse();
  if (typeof response === 'string') return response;
  const { message } = response as { message?: unknown };
  if (typeof message === 'string') return message;
  if (Array.isArray(message)) return message.join('; ');
  return exception.message;
}
