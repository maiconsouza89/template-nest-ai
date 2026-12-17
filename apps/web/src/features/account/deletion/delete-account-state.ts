import type { AccountDialogState } from '../account-dialog-error';
import type { PreviewOrganization } from './read-deletion-preview.api';

/**
 * What the dialog of the deletion shows after an answer: why the API
 * refused, the error of the field, or the organizations that block the
 * deletion since the page opened. Never the password. A success redirects
 * instead.
 */
export interface DeleteAccountState extends AccountDialogState {
  passwordError?: string;
  blockingOrganizations?: PreviewOrganization[];
}

/** The dialog before an answer: nothing to show. */
export const INITIAL_DELETE_ACCOUNT_STATE: DeleteAccountState = {};

export const DELETE_ACCOUNT_MESSAGES = {
  // As the login.
  missing: 'Informe sua senha',
  // The API is the one that knows it: its 422 shows here.
  invalid: 'Senha incorreta',
};

/** As the login: a password set under older rules still proves the account. */
export const PASSWORD_MAX_LENGTH = 1024;
