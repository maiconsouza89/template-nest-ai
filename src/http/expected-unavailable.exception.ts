import { ServiceUnavailableException } from '@nestjs/common';

/**
 * A 503 answered on purpose, such as a failed health check or a shutdown in
 * progress. Whoever throws it has already logged the cause, so the request is
 * logged as a warning and no error line is written. Any other 503 is logged
 * as the failure it is.
 */
export class ExpectedUnavailableException extends ServiceUnavailableException {}
