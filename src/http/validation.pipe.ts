import {
  type ArgumentMetadata,
  BadRequestException,
  StandardSchemaValidationPipe,
} from '@nestjs/common';

export interface ValidationIssue {
  /** Dotted path of the invalid field, e.g. `address.city`. */
  path: string;
  message: string;
}

// A large invalid array yields one issue per element: report the first ones.
const MAX_ISSUES = 100;

/** Thrown for invalid request input; the filter exposes `errors` in the body. */
export class ValidationException extends BadRequestException {
  constructor(readonly errors: ValidationIssue[]) {
    super('The request is invalid.');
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
          issues.slice(0, MAX_ISSUES).map((issue) => ({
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

  override async transform<T = any>(
    value: T,
    metadata: ArgumentMetadata,
  ): Promise<T> {
    try {
      return await super.transform(value, metadata);
    } catch (error) {
      if (error instanceof ValidationException) {
        // The issues of a single value (`@Param('id', { schema })`) or of a
        // body that is not an object at all have no path: name the input.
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
