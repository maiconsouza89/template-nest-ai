import { z } from 'zod';
import type { UserAccount } from './users.service.js';
import { USER_ROLES } from './users.table.js';

// The name of an account: what `PATCH /users/me` and the sign-up take, the
// rules of the name of an organization. Here, a public file, so the sign-up
// in `auth` uses the same rule.
export const accountNameSchema = z.string().trim().min(1).max(100);

/** The name of an account in a response: `null` until it sets one. */
const personNameSchema = z
  .string()
  .nullable()
  .describe('`null` when the account has no name.');

/** An account inside another resource: a member, an author, who invited. */
export const personSchema = z.object({
  id: z.uuid(),
  email: z.email(),
  name: personNameSchema,
});

// The body of the responses, and the OpenAPI component `UserResponse`; the
// type the mapper returns comes from it.
export const userResponseSchema = z
  .object({
    id: z.uuid(),
    email: z.email(),
    name: personNameSchema,
    emailVerified: z.boolean(),
    role: z.enum(USER_ROLES).describe('The role in the whole system.'),
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime(),
  })
  .meta({
    id: 'UserResponse',
    example: {
      id: '0198c0de-0000-7000-8000-000000000001',
      email: 'ana@example.com',
      name: 'Ana Souza',
      emailVerified: true,
      role: 'user',
      createdAt: '2026-12-01T12:00:00.000Z',
      updatedAt: '2026-12-01T12:00:00.000Z',
    },
  });
export type UserResponse = z.infer<typeof userResponseSchema>;

// Named fields, so a field added to the account stays out of the responses
// until it is listed here.
export function toUserResponse(user: UserAccount): UserResponse {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    emailVerified: user.emailVerified,
    role: user.role,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}
