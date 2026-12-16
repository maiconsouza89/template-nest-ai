import { z } from 'zod';
import { newPasswordSchema } from '../auth/auth.mapper.js';

// The current password has no rules, as at the login: one set under older
// rules still proves the account. The limit only bounds the work of a request.
export const changePasswordSchema = z.object({
  currentPassword: z.string().max(1024),
  newPassword: newPasswordSchema,
});
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
