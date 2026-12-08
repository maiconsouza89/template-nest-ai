// What the codes of the problems of the API mean in each flow of the
// account, for `problemMessage()`. The codes every form shares are in
// `@/lib/api/problems`.

export const LOGIN_PROBLEMS = {
  invalid_credentials: 'Email ou senha incorretos.',
};

export const REGISTER_PROBLEMS = {
  email_already_registered: 'Já existe uma conta com este email.',
};

// Asking for another verification link or for a reset link: the limits of
// those routes are of a few each 10 minutes, not the one by minute.
export const LINK_REQUEST_PROBLEMS = {
  too_many_requests: 'Aguarde alguns minutos para pedir outro link.',
};
