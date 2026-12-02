import type { PipeTransform } from '@nestjs/common';
import { z } from 'zod';
import type { NotFoundError } from './domain-error.js';

const idSchema = z.uuid();

/**
 * The `:id` of a route: `@Param('id', new IdParamPipe(TaskNotFoundError))`.
 * A value that is not a UUID names no resource, so it is answered like one
 * that does not exist (404, with the error of the feature) instead of a
 * validation error, and never reaches a `uuid` column, which would refuse it.
 */
export class IdParamPipe implements PipeTransform<string, string> {
  constructor(private readonly NotFound: new () => NotFoundError) {}

  transform(value: string): string {
    if (!idSchema.safeParse(value).success) throw new this.NotFound();
    return value;
  }
}
