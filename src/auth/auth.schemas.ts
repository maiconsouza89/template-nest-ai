import { z } from 'zod';

// What `PasswordHasher.hash()` accepts, measured as it measures: in bytes,
// after NFKC normalization (one character can expand to many).
const MAX_PASSWORD_BYTES = 4096;

// Length only, no composition rules (NIST SP 800-63B). Counted in characters
// (code points): `String.length` would count an emoji twice.
const newPasswordSchema = z
  .string()
  .refine(
    (password) => {
      const { length } = Array.from(password);
      return length >= 12 && length <= 128;
    },
    { error: 'expected 12 to 128 characters' },
  )
  .refine(
    (password) =>
      Buffer.byteLength(password.normalize('NFKC')) <= MAX_PASSWORD_BYTES,
    { error: 'too long once normalized' },
  );

export const registerSchema = z.object({
  email: z.email().max(254),
  password: newPasswordSchema,
});
export type RegisterInput = z.infer<typeof registerSchema>;

// No password rules here: they are checked when a password is set, so one set
// under older rules still signs in. The limit only bounds the work of a
// request. The email follows the format of the sign-up, after the spaces at
// the ends are dropped as the lookup drops them; the format also refuses NUL,
// which the database lookup could not take.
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
