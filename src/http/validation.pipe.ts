import {
  type ArgumentMetadata,
  BadRequestException,
  StandardSchemaValidationPipe,
} from '@nestjs/common';

import type { ValidationIssue } from './problem-details.schema.js';

/** Thrown for invalid request input; the filter exposes `errors` in the body. */
export class ValidationException extends BadRequestException {
  constructor(readonly errors: ValidationIssue[]) {
    super('The request is invalid.', { errorCode: 'validation_error' });
  }
}

/**
 * Validates parameters that declare a `schema` (`@Body({ schema })`) and
 * reports every issue as `{ path, message }`.
 */
export class ValidationPipe extends StandardSchemaValidationPipe {
  constructor() {
    super({
      exceptionFactory: (issues) =>
        new ValidationException(
          issues.map((issue) => ({
            path: (issue.path ?? [])
              .map((segment) =>
                String(typeof segment === 'object' ? segment.key : segment),
              )
              .join('.'),
            message: issue.message,
          })),
        ),
    });
  }

  override async transform<T>(
    value: T,
    metadata: ArgumentMetadata,
  ): Promise<T> {
    try {
      return await super.transform(value, metadata);
    } catch (error) {
      if (error instanceof ValidationException) {
        // A single value (`@Param('id', { schema })`) has no path: name it.
        const { data: parameter, type } = metadata;
        throw new ValidationException(
          error.errors.map(({ path, message }) => ({
            path: [parameter, path].filter(Boolean).join('.') || type,
            message,
          })),
        );
      }
      throw error;
    }
  }
}
