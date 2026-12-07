import type { TokenPair } from '@nestjs/authentication';
import { z } from 'zod';

// The bodies of the responses of `auth`, and their OpenAPI components; the
// types the controller returns come from them. The account of the sign-up is
// the `UserResponse` of `users`.
export const tokenPairResponseSchema = z
  .object({
    accessToken: z
      .string()
      .describe('A JWT, sent as `Authorization: Bearer <accessToken>`.'),
    expiresIn: z
      .number()
      .int()
      .positive()
      .describe('Seconds until the access token expires.'),
    refreshToken: z
      .string()
      .describe('Opaque and single use: `POST /auth/refresh` exchanges it.'),
  })
  .meta({
    id: 'TokenPairResponse',
    example: {
      accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIwMTk4…',
      expiresIn: 900,
      refreshToken: 'q3Jv2mX8b1tZ0pW7yH4kLcN9sR6uE5aD',
    },
  });
export type TokenPairResponse = z.infer<typeof tokenPairResponseSchema>;

export const emailVerifiedResponseSchema = z
  .object({ emailVerified: z.literal(true) })
  .meta({ id: 'EmailVerifiedResponse', example: { emailVerified: true } });
export type EmailVerifiedResponse = z.infer<typeof emailVerifiedResponseSchema>;

export const passwordResetResponseSchema = z
  .object({ passwordReset: z.literal(true) })
  .meta({ id: 'PasswordResetResponse', example: { passwordReset: true } });
export type PasswordResetResponse = z.infer<typeof passwordResetResponseSchema>;

// Named fields, so a field the package adds to its `TokenPair` stays out of
// the responses until it is listed here.
export function toTokenPairResponse(tokens: TokenPair): TokenPairResponse {
  return {
    accessToken: tokens.accessToken,
    expiresIn: tokens.expiresIn,
    refreshToken: tokens.refreshToken,
  };
}
