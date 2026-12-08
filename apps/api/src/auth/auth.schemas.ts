import { z } from 'zod';

// Length only, no composition rules (NIST SP 800-63B).
const newPasswordSchema = z.string().min(12).max(128);

const credentialsSchema = z.object({
  email: z.email().max(254),
  password: newPasswordSchema,
});

// One of two forms, never both nor neither: the account with an
// organization it owns, or with the invitation of the link that brought it.
export const registerSchema = z.xor([
  credentialsSchema.extend({
    // The organization created with the account; the rules of its rename.
    organizationName: z.string().trim().min(1).max(100),
  }),
  credentialsSchema.extend({
    // Opaque, as in the acceptance: the service decides whether it is one.
    invitationToken: z.string().min(1).max(512),
  }),
]);
export type RegisterInput = z.infer<typeof registerSchema>;

// No password rules here, so a password set under older rules still signs in.
// The email is trimmed as the lookup trims it.
export const loginSchema = z.object({
  email: z.string().trim().pipe(z.email().max(254)),
  password: z.string().max(1024),
});
export type LoginInput = z.infer<typeof loginSchema>;

// The token is opaque: `TokenService` decides whether it is one. The limit
// only bounds the work of a request.
export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1).max(512),
});
export type RefreshTokenInput = z.infer<typeof refreshTokenSchema>;

// The token is opaque: `EmailVerificationService` decides whether it is one.
// The limit only bounds the work of a request.
export const verifyEmailSchema = z.object({
  token: z.string().min(1).max(512),
});
export type VerifyEmailInput = z.infer<typeof verifyEmailSchema>;

// Any text: an address with no account, or that is not one, gets the same
// answer as a registered one. The limit only bounds the work of a request.
export const forgotPasswordSchema = z.object({
  email: z.string().min(1).max(254),
});
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

// The password follows the rules of the sign-up.
export const resetPasswordSchema = z.object({
  token: z.string().min(1).max(512),
  password: newPasswordSchema,
});
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
