import type { SessionRecord } from '@nestjs/authentication';
import { z } from 'zod';
import { readUserAgent } from './user-agent.js';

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
