// What the codes of the problems of the API mean in each flow of the
// account, for `problemMessage()`. The codes every form shares are in
// `@/lib/api/problems`.

export const LOGIN_PROBLEMS = {
  invalid_credentials: 'Email ou senha incorretos.',
};

export const REGISTER_PROBLEMS = {
  email_already_registered: 'Já existe uma conta com este email.',
};

export const RESEND_VERIFICATION_PROBLEMS = {
  // The limit of this route is of 3 each 10 minutes, not the one by minute.
  too_many_requests: 'Aguarde alguns minutos para pedir outro link.',
};
