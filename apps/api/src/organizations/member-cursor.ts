import { z } from 'zod';

/**
 * Where the previous page of members ended: its last member, by the instant
 * they joined and their user id. The instant is the text the database gives,
 * in UTC to the microsecond: a `Date` keeps only milliseconds, and a cursor
 * cut to them would give the last member of the page again.
 */
export interface MemberCursor {
  joinedAt: string;
  userId: string;
}

// The JSON inside the cursor, with short keys: it travels in URLs.
const cursorSchema = z.object({ v: z.iso.datetime(), id: z.uuid() });

/** The opaque `nextCursor` of a page of members that ends on `cursor`. */
export function encodeMemberCursor({ joinedAt, userId }: MemberCursor): string {
  return Buffer.from(JSON.stringify({ v: joinedAt, id: userId })).toString(
    'base64url',
  );
}

/** The cursor `text` holds, or `undefined` for what no page gave out. */
export function decodeMemberCursor(text: string): MemberCursor | undefined {
  let json: unknown;
  try {
    json = JSON.parse(Buffer.from(text, 'base64url').toString('utf8'));
  } catch {
    return undefined;
  }
  const parsed = cursorSchema.safeParse(json);
  return parsed.success
    ? { joinedAt: parsed.data.v, userId: parsed.data.id }
    : undefined;
}
