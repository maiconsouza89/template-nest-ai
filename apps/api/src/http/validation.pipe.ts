import {
  type ArgumentMetadata,
  BadRequestException,
  StandardSchemaValidationPipe,
} from '@nestjs/common';

import type { ValidationIssue } from './problem-details.schema.js';

// A Standard Schema issue, as far as the pipe reads it.
interface Issue {
  readonly message: string;
  readonly path?: readonly (PropertyKey | { readonly key: PropertyKey })[];
}

const keysOf = (issue: Issue) =>
  (issue.path ?? []).map((segment) =>
    typeof segment === 'object' ? segment.key : segment,
  );

const pathOf = (issue: Issue) => keysOf(issue).map(String).join('.');

// What Zod adds to the issue of a union no option matched: the issues of
// each option, with paths relative to the union.
type UnionIssue = Issue & { code: 'invalid_union'; errors: Issue[][] };

// A union that more than one option matched (`z.xor`) has no `errors`.
const isUnionIssue = (issue: Issue): issue is UnionIssue => {
  const { code, errors } = issue as Partial<UnionIssue>;
  return code === 'invalid_union' && !!errors?.length;
};

/** What `value` holds at the path of `issue`; `undefined` when not sent. */
function valueAt(value: unknown, issue: Issue): unknown {
  let found = value;
  for (const key of keysOf(issue)) {
    if (typeof found !== 'object' || found === null) return undefined;
    found = (found as Record<PropertyKey, unknown>)[key];
  }
  return found;
}

/**
 * The issues of a union are those of the option `value` came closest to:
 * the one that asks for the fewest fields it does not have, then the one
 * with the fewest issues. A sign-up with an organization and a short
 * password gets an error on `password`, and none on the `invitationToken`
 * of the other form. Options as close give all their issues, once each.
 */
function flattenUnions(issues: readonly Issue[], value: unknown): Issue[] {
  return issues.flatMap((issue) => {
    if (!isUnionIssue(issue)) return [issue];
    const inner = valueAt(value, issue);
    const options = issue.errors.map((option) => {
      const flat = flattenUnions(option, inner);
      const missing = flat.filter(
        (found) => valueAt(inner, found) === undefined,
      );
      return { flat, distance: [missing.length, flat.length] };
    });
    const [closest] = options
      .map(({ distance }) => distance)
      .sort(([a, b], [c, d]) => a - c || b - d);
    const located = new Map<string, Issue>();
    for (const { flat, distance } of options) {
      if (distance[0] !== closest[0] || distance[1] !== closest[1]) continue;
      for (const found of flat) {
        const path = [...(issue.path ?? []), ...(found.path ?? [])];
        const absolute = { ...found, path };
        located.set(`${pathOf(absolute)}\n${found.message}`, absolute);
      }
    }
    return [...located.values()];
  });
}

/** Thrown for invalid request input; the filter exposes `errors` in the body. */
export class ValidationException extends BadRequestException {
  constructor(readonly errors: ValidationIssue[]) {
    super('The request is invalid.', { errorCode: 'validation_error' });
  }
}

// What the schema found, before `transform` reports it with the value at hand.
class SchemaIssues extends Error {
  constructor(readonly issues: readonly Issue[]) {
    super('The value does not match its schema.');
  }
}

/**
 * Validates parameters that declare a `schema` (`@Body({ schema })`) and
 * reports every issue as `{ path, message }`; a union no option matched, by
 * the issues of the option the value came closest to.
 */
export class ValidationPipe extends StandardSchemaValidationPipe {
  constructor() {
    super({ exceptionFactory: (issues) => new SchemaIssues(issues) });
  }

  override async transform<T>(
    value: T,
    metadata: ArgumentMetadata,
  ): Promise<T> {
    try {
      return await super.transform(value, metadata);
    } catch (error) {
      if (!(error instanceof SchemaIssues)) throw error;
      // A single value (`@Param('id', { schema })`) has no path: name it.
      const { data: parameter, type } = metadata;
      throw new ValidationException(
        flattenUnions(error.issues, value).map((issue) => ({
          path: [parameter, pathOf(issue)].filter(Boolean).join('.') || type,
          message: issue.message,
        })),
      );
    }
  }
}
