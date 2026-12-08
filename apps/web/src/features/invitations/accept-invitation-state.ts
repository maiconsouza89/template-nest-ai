/** What the Server Action that accepts the invitation gives back to the page. */
export type AcceptInvitationState =
  | { status: 'idle' }
  /** The API did not answer, or answered an error the page cannot tell. */
  | { status: 'failed'; message: string };
