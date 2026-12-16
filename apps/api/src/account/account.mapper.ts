import type { SessionRecord } from '@nestjs/authentication';
import { z } from 'zod';
import type {
  AccountDeletionPreview,
  NamedOrganization,
} from '../organizations/organizations.service.js';
import { readUserAgent } from './user-agent.js';

const namedOrganizationSchema = z.object({ id: z.uuid(), name: z.string() });

// The body of `GET /users/me/deletion`, and the OpenAPI component
// `AccountDeletionPreviewResponse`; the type the mapper returns comes from it.
export const accountDeletionPreviewResponseSchema = z
  .object({
    blockingOrganizations: z
      .array(namedOrganizationSchema)
      .describe(
        'The organizations the account is the only owner of, with other members: while there is one, the account cannot be deleted.',
      ),
    organizationsToDelete: z
      .array(namedOrganizationSchema)
      .describe(
        'The organizations the account is the only member of: they are deleted with it, with their tasks.',
      ),
  })
  .meta({
    id: 'AccountDeletionPreviewResponse',
    example: {
      blockingOrganizations: [
        { id: '0198c0de-0000-7000-8000-000000000010', name: 'Acme' },
      ],
      organizationsToDelete: [
        { id: '0198c0de-0000-7000-8000-000000000020', name: 'Solo' },
      ],
    },
  });
export type AccountDeletionPreviewResponse = z.infer<
  typeof accountDeletionPreviewResponseSchema
>;

const toNamedOrganization = ({ id, name }: NamedOrganization) => ({
  id,
  name,
});

// Named fields, so a field added to the preview stays out of the response
// until it is listed here.
export function toAccountDeletionPreviewResponse(
  preview: AccountDeletionPreview,
): AccountDeletionPreviewResponse {
  return {
    blockingOrganizations: preview.blocking.map(toNamedOrganization),
    organizationsToDelete: preview.toDelete.map(toNamedOrganization),
  };
}

const SESSION_EXAMPLE = {
  id: 'n4bQgYhMfWWaL-qgxVrQFaO_TxsrC4Is0V1sFbDwCgg',
  current: true,
  browser: 'Chrome',
  os: 'Windows',
  createdAt: '2026-12-16T12:00:00.000Z',
  lastActiveAt: '2026-12-16T12:30:00.000Z',
};

// A session of the account, and the OpenAPI component `SessionResponse`. The
// IP and the user agent the session keeps never leave the API: only the
// names read from it.
export const sessionResponseSchema = z
  .object({
    id: z.string().describe('The id of the session: the SHA-256 of its token.'),
    current: z.boolean().describe('`true` for the session of the request.'),
    browser: z
      .string()
      .nullable()
      .describe('`null` when the API does not recognize it.'),
    os: z
      .string()
      .nullable()
      .describe('`null` when the API does not recognize it.'),
    createdAt: z.iso.datetime(),
    lastActiveAt: z.iso.datetime(),
  })
  .meta({ id: 'SessionResponse', example: SESSION_EXAMPLE });
export type SessionResponse = z.infer<typeof sessionResponseSchema>;

export const sessionListResponseSchema = z
  .object({ items: z.array(sessionResponseSchema) })
  .meta({
    id: 'SessionListResponse',
    example: {
      items: [
        { ...SESSION_EXAMPLE, browser: null, os: null },
        {
          ...SESSION_EXAMPLE,
          id: 'YDA64iuZiGG847KPM-7BvnWKITyGyTwHbb6fVYwRx1I',
          current: false,
          createdAt: '2026-12-15T09:00:00.000Z',
          lastActiveAt: '2026-12-16T12:25:00.000Z',
        },
      ],
    },
  });
export type SessionListResponse = z.infer<typeof sessionListResponseSchema>;

// Named fields: the rest of the session, its `metadata` first, stays out.
export function toSessionResponse(
  session: SessionRecord,
  currentId: string,
): SessionResponse {
  const { browser, os } = readUserAgent(session.metadata?.userAgent);
  return {
    id: session.id,
    current: session.id === currentId,
    browser,
    os,
    createdAt: session.createdAt.toISOString(),
    lastActiveAt: session.lastActiveAt.toISOString(),
  };
}
