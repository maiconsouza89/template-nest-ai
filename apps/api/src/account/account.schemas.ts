import { z } from 'zod';
import { newPasswordSchema } from '../auth/auth.mapper.js';

// The current password has no rules, as at the login: one set under older
// rules still proves the account. The limit only bounds the work of a request.
export const changePasswordSchema = z.object({
  currentPassword: z.string().max(1024),
  newPassword: newPasswordSchema,
});
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

// What confirms the deletion of the account: its password, with no rules,
// as the current password above.
export const deleteAccountSchema = z.object({
  password: z.string().max(1024),
});
export type DeleteAccountInput = z.infer<typeof deleteAccountSchema>;

// The id of a session: the SHA-256 of its token, in base64url, as
// `@nestjs/authentication` keeps it.
export const sessionIdSchema = z.string().regex(/^[A-Za-z0-9_-]{43}$/);
