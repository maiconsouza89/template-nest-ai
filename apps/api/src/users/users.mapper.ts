import { z } from 'zod';
import type { ImageStorageService } from '../storage/image-storage.service.js';
import type { UserAccount } from './users.service.js';
import { type Person, USER_ROLES } from './users.table.js';

// The name of an account: what `PATCH /users/me` and the sign-up take, the
// rules of the name of an organization. Here, a public file, so the sign-up
// in `auth` uses the same rule.
export const accountNameSchema = z.string().trim().min(1).max(100);

/** The name of an account in a response: `null` until it sets one. */
const personNameSchema = z
  .string()
  .nullable()
  .describe('`null` when the account has no name.');

/** An image in a response, `what` of `owner`: the public URL of the file. */
export const imageUrlSchema = (what: string, owner: string) =>
  z
    .url()
    .nullable()
    .describe(
      `The public URL of the ${what}, a WebP of 256×256; \`null\` when ${owner} has none.`,
    );

export const photoUrlSchema = imageUrlSchema('photo', 'the account');

/** The `photoUrl` of the examples of the OpenAPI document. */
export const PHOTO_URL_EXAMPLE =
  'http://localhost:9000/template-nest-ai-images/photos/0198c0de-7a1e-7000-8000-00000000f070.webp';

/** An account inside another resource: a member, an author, who invited. */
export const personSchema = z.object({
  id: z.uuid(),
  email: z.email(),
  name: personNameSchema,
  photoUrl: photoUrlSchema,
});
export type PersonResponse = z.infer<typeof personSchema>;

/** Builds the public URL of an image from its key: `ImageStorageService.url`. */
export type ImageUrl = ImageStorageService['url'];

export function toPersonResponse(
  person: Person,
  imageUrl: ImageUrl,
): PersonResponse {
  return {
    id: person.id,
    email: person.email,
    name: person.name,
    photoUrl: imageUrl(person.photoKey),
  };
}

// The body of the responses, and the OpenAPI component `UserResponse`; the
// type the mapper returns comes from it.
export const userResponseSchema = z
  .object({
    id: z.uuid(),
    email: z.email(),
    name: personNameSchema,
    photoUrl: photoUrlSchema,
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
      photoUrl: PHOTO_URL_EXAMPLE,
      emailVerified: true,
      role: 'user',
      createdAt: '2026-12-01T12:00:00.000Z',
      updatedAt: '2026-12-01T12:00:00.000Z',
    },
  });
export type UserResponse = z.infer<typeof userResponseSchema>;

// Named fields, so a field added to the account stays out of the responses
// until it is listed here.
export function toUserResponse(
  user: UserAccount,
  imageUrl: ImageUrl,
): UserResponse {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    photoUrl: imageUrl(user.photoKey),
    emailVerified: user.emailVerified,
    role: user.role,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}
