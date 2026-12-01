import type { NestNodeApplication } from '@nestjs/platform-node';
import {
  DocumentBuilder,
  type OpenAPIObject,
  type SchemaObject,
  SwaggerModule,
} from '@nestjs/swagger';
import { z } from 'zod';
import { problemDetailsSchema } from './problem-details.schema.js';

/**
 * Serves Swagger UI at `/docs` and the OpenAPI document at `/docs-json`, both
 * outside `/api/v1`. Request schemas come from the Zod schemas of
 * `@Body/@Query/@Param({ schema })`; the document is built on first use.
 */
export function setupOpenApi(app: NestNodeApplication): void {
  const config = new DocumentBuilder()
    .setTitle('Template Nest AI')
    .setVersion('1')
    // The global filter answers every error of every route the same way, so
    // the document says it once, as the `default` response of each operation.
    .addGlobalResponse({
      status: 'default',
      description: 'Any error, as RFC 9457 problem details.',
      content: {
        'application/problem+json': {
          schema: { $ref: '#/components/schemas/ProblemDetails' },
        },
      },
    })
    .build();
  SwaggerModule.setup(
    'docs',
    app,
    () =>
      withProblemDetailsSchema(
        SwaggerModule.createDocument(app, config, {
          // A schema with no JSON Schema form (a date, a bigint) is published
          // as "any value" instead of failing the whole document.
          standardSchemaConverter: (schema, { schemaType }) =>
            schema instanceof z.ZodType
              ? {
                  schema: z.toJSONSchema(schema, {
                    target: 'openapi-3.0',
                    io: schemaType,
                    unrepresentable: 'any',
                  }),
                }
              : undefined,
          // The default id carries the version as `api/v1`, slash included.
          operationIdFactory: (controller, method, version) =>
            [controller, method, version?.replace(/\W+/g, '_')]
              .filter(Boolean)
              .join('_'),
        }),
      ),
    // Only the JSON form of the document; no `/docs-yaml`.
    { raw: ['json'] },
  );
}

function withProblemDetailsSchema(document: OpenAPIObject): OpenAPIObject {
  document.components ??= {};
  document.components.schemas ??= {};
  // `input` leaves the object open: RFC 9457 lets a problem carry extensions.
  // Zod's JSON Schema type is wider than the OpenAPI one (`not: false`).
  document.components.schemas.ProblemDetails = z.toJSONSchema(
    problemDetailsSchema,
    { target: 'openapi-3.0', io: 'input' },
  ) as SchemaObject;
  return document;
}
