import type { NestNodeApplication } from '@nestjs/platform-node';
import {
  DocumentBuilder,
  type OpenAPIObject,
  type SchemaObject,
  SwaggerModule,
} from '@nestjs/swagger';
import { z } from 'zod';
import { SESSION_COOKIE_NAME } from '../config/auth.config.js';
import { problemDetailsSchema } from './problem-details.schema.js';

/** The `content` of an error response: a problem of `ProblemDetails`. */
export const PROBLEM_DETAILS_CONTENT = {
  'application/problem+json': {
    schema: { $ref: '#/components/schemas/ProblemDetails' },
  },
};

/** Where Swagger UI is served; its static files are mounted under it. */
export const OPENAPI_PATH = '/docs';

/**
 * The OpenAPI document of the app. `/docs-json` serves it and
 * `openapi.cli.ts` writes it to `openapi.json`: change the document here.
 * Request schemas come from the Zod schemas of
 * `@Body/@Query/@Param({ schema })`.
 */
export function createOpenApiDocument(app: NestNodeApplication): OpenAPIObject {
  const config = new DocumentBuilder()
    .setTitle('Template Nest AI')
    .setVersion('1')
    // The session cookie; a closed controller or route asks for it with
    // `@ApiCookieAuth()`.
    .addCookieAuth(SESSION_COOKIE_NAME)
    // The global filter answers every error of every route the same way.
    .addGlobalResponse({
      status: 'default',
      description: 'Any error, as RFC 9457 problem details.',
      content: PROBLEM_DETAILS_CONTENT,
    })
    .build();
  return withProblemDetailsSchema(
    SwaggerModule.createDocument(app, config, {
      // Keeps the ids generated clients depend on (`..._api_v1`).
      operationIdFactory: (controller, method, version) =>
        [controller, method, version && `api_${version}`]
          .filter(Boolean)
          .join('_'),
    }),
  );
}

// Serves Swagger UI at `/docs` and the document at `/docs-json`.
export function setupOpenApi(app: NestNodeApplication): void {
  SwaggerModule.setup(
    OPENAPI_PATH.slice(1),
    app,
    () => createOpenApiDocument(app),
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
