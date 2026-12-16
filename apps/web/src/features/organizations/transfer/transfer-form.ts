// The form of the dialog of the transfer: the Select sends the `userId` of
// the member chosen, and each candidate has its email in a hidden field of
// its own, which the action reads for the notice.

/** The name of the hidden field of the email of the candidate of `userId`. */
export const candidateEmailField = (userId: string) => `email:${userId}`;
