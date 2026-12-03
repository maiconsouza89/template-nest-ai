import type { NestNodeApplication } from '@nestjs/platform-node';
import {
  DocumentBuilder,
  type OpenAPIObject,
  type SchemaObject,
  SwaggerModule,
} from '@nestjs/swagger';
import { z } from 'zod';
import { problemDetailsSchema } from './problem-details.schema.js';

/** Where Swagger UI is served; its static files are mounted under it. */
export const OPENAPI_PATH = '/docs';

// Serves Swagger UI at `/docs` and the document at `/docs-json`. Request
// schemas come from the Zod schemas of `@Body/@Query/@Param({ schema })`.
export function setupOpenApi(app: NestNodeApplication): void {
  const config = new DocumentBuilder()
    .setTitle('Template Nest AI')
    .setVersion('1')
    // The access token; a closed controller or route asks for it with
    // `@ApiBearerAuth()`.
    .addBearerAuth()
    // The global filter answers every error of every route the same way.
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
    OPENAPI_PATH.slice(1),
    app,
    () =>
      withProblemDetailsSchema(
        SwaggerModule.createDocument(app, config, {
          // Keeps the ids generated clients depend on (`..._api_v1`).
          operationIdFactory: (controller, method, version) =>
            [controller, method, version && `api_${version}`]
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
  document.components.schemas.ProblemDetails = z.toJSONSchema(
    problemDetailsSchema,
    { target: 'openapi-3.0', io: 'input' },
  ) as SchemaObject;
  return document;
}
