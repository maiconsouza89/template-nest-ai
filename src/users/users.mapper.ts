import { z } from 'zod';
import type { UserAccount } from './users.service.js';
import { USER_ROLES } from './users.table.js';

// The body of the responses, and the OpenAPI component `UserResponse`; the
// type the mapper returns comes from it.
export const userResponseSchema = z
  .object({
    id: z.uuid(),
    email: z.email(),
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
    emailVerified: user.emailVerified,
    role: user.role,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}
