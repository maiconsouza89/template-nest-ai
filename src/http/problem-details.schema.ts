import { z } from 'zod';

const validationIssueSchema = z.object({
  path: z.string().describe('Dotted path of the invalid field: address.city.'),
  message: z.string(),
});

export type ValidationIssue = z.infer<typeof validationIssueSchema>;

/**
 * RFC 9457 body, plus the `requestId` and `errors` extensions. The filter
 * builds its responses with this type and the OpenAPI document publishes the
 * schema.
 */
export const problemDetailsSchema = z.object({
  type: z.string().describe('Stable identifier: /problems/<code>.'),
  title: z.string().describe('Name of the HTTP status.'),
  status: z.int().min(100).max(599).describe('HTTP status of the response.'),
  detail: z.string().describe('Explanation of this occurrence.'),
  instance: z.string().describe('Request path, without the query string.'),
  requestId: z.string().describe('Same value as the X-Request-Id header.'),
  errors: z
    .array(validationIssueSchema)
    .optional()
    .describe('Only in validation_error: one item per invalid field.'),
});

export type ProblemDetails = z.infer<typeof problemDetailsSchema>;
