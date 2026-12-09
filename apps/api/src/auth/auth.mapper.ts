import { z } from 'zod';

// The bodies of the responses of `auth`, and their OpenAPI components; the
// types the controller returns come from them. The account of the sign-up
// and of the login is the `UserResponse` of `users`.
export const emailVerifiedResponseSchema = z
  .object({ emailVerified: z.literal(true) })
  .meta({ id: 'EmailVerifiedResponse', example: { emailVerified: true } });
export type EmailVerifiedResponse = z.infer<typeof emailVerifiedResponseSchema>;

export const passwordResetResponseSchema = z
  .object({ passwordReset: z.literal(true) })
  .meta({ id: 'PasswordResetResponse', example: { passwordReset: true } });
export type PasswordResetResponse = z.infer<typeof passwordResetResponseSchema>;
