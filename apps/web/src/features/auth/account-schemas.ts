import 'server-only';
import { z } from 'zod';
import { EMAIL_MESSAGES } from './account-fields';

// Apart from `account-fields.ts`, which the forms import in the browser: only
// the Server Actions import this file, and Zod stays out of the bundle.

/** The email of every form of the account: the rules are the API's. */
export const emailSchema = z
  .string(EMAIL_MESSAGES.missing)
  .trim()
  .min(1, EMAIL_MESSAGES.missing)
  .pipe(z.email(EMAIL_MESSAGES.invalid));
