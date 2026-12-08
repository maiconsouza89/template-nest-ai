/** What the Server Action that confirms the email gives back to the page. */
export type VerifyEmailState =
  | { status: 'idle' }
  /**
   * Confirmed, and the link was not of the account of the session: with
   * that one, the action goes to the account page.
   */
  | { status: 'verified'; signedIn: boolean }
  /**
   * The link was used, has expired or was replaced by a newer one.
   * `account` is the email of the account of the session: `none` without
   * a session.
   */
  | { status: 'invalid'; account: 'verified' | 'unverified' | 'none' }
  | { status: 'failed'; message: string };

/** What the Server Action that asks for another link gives back. */
export type ResendVerificationState =
  | { status: 'idle' }
  | { status: 'sent' }
  | { status: 'failed'; message: string };
