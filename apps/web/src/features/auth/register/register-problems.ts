// What the codes of the problems of the API mean in the sign-up, for
// `problemMessage()`. The codes every form shares are in `@/lib/api/problems`.
export const REGISTER_PROBLEMS = {
  email_already_registered: 'Já existe uma conta com este email.',
};

// The sign-up from an invitation answers, besides, as the acceptance does.
export const INVITATION_REGISTER_PROBLEMS = {
  ...REGISTER_PROBLEMS,
  invalid_invitation_token:
    'Este convite não vale mais. Peça um novo a quem convidou.',
  invitation_email_mismatch: 'Este convite é para outro email.',
};
