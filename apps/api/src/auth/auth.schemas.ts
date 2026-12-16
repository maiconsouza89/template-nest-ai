import { z } from 'zod';
import { accountNameSchema } from '../users/users.mapper.js';

// Length only, no composition rules (NIST SP 800-63B).
const newPasswordSchema = z.string().min(12).max(128);

const credentialsSchema = z.object({
  name: accountNameSchema,
  email: z.email().max(254),
  password: newPasswordSchema,
});

// One of two forms, never both: the account with an organization it owns,
// named or not, or with the invitation of the link that brought it. Each
// form refuses the field of the other: an object drops a key it does not
// declare, and the form with an optional organization would then also take
// the body of an invitation.
export const registerSchema = z.xor([
  credentialsSchema.extend({
    // The organization created with the account; the rules of its rename.
    // Without it, the service names it.
    organizationName: z.string().trim().min(1).max(100).optional(),
    invitationToken: z
      .never({ error: 'Not together with organizationName.' })
      .optional(),
  }),
  credentialsSchema.extend({
    // Opaque, as in the acceptance: the service decides whether it is one.
    invitationToken: z.string().min(1).max(512),
    organizationName: z
      .never({ error: 'Not together with invitationToken.' })
      .optional(),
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
