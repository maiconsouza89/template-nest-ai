import { z } from 'zod';
import { EMAIL_MAX_LENGTH, MAX_INVITATIONS } from './step-fields';

/** The emails of the field Emails, as the step Convites reads them. */
export interface ParsedEmails {
  /** Each email once, in the order of the field. */
  emails: string[];
  /** The ones that are not an email, in the order of the field. */
  invalid: string[];
  /** Whether there are more than the step invites at once. */
  tooMany: boolean;
}

// The check of the dialog Convidar: the API still decides.
const email = z.email().max(EMAIL_MAX_LENGTH);

/**
 * The emails of `text`, separated by commas or by lines: each trimmed, the
 * empty ones dropped, and a repeated one, whatever its case, kept once.
 */
export function parseEmails(text: string): ParsedEmails {
  const seen = new Set<string>();
  const emails: string[] = [];
  for (const part of text.split(/[,\r\n]/)) {
    const trimmed = part.trim();
    const key = trimmed.toLowerCase();
    if (trimmed === '' || seen.has(key)) continue;
    seen.add(key);
    emails.push(trimmed);
  }
  return {
    emails,
    invalid: emails.filter((each) => !email.safeParse(each).success),
    tooMany: emails.length > MAX_INVITATIONS,
  };
}
