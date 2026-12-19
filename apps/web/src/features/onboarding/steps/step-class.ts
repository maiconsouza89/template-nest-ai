// The look of the steps, the one of the account pages, whose classes are
// private to `auth` (`AUTH_FIELDS_CLASS` and `AUTH_ACTION_CLASS`, of
// `features/auth/auth-page.tsx`): the fields and the buttons of 44px, with
// text of 16px, as the approved frames.

/** The fields of a step, by their slots: an input, a text and a list. */
export const STEP_FIELDS_CLASS = [
  '[&_[data-slot=input]]:h-11 [&_[data-slot=input]]:rounded-sm [&_[data-slot=input]]:px-3 [&_[data-slot=input]]:text-base',
  '[&_[data-slot=textarea]]:rounded-sm [&_[data-slot=textarea]]:px-3 [&_[data-slot=textarea]]:text-base',
  // The size of the trigger is a data attribute: the height wins over it.
  '[&_[data-slot=select-trigger]]:h-11! [&_[data-slot=select-trigger]]:rounded-sm [&_[data-slot=select-trigger]]:px-3 [&_[data-slot=select-trigger]]:text-base',
].join(' ');

/** The main button of a step, as wide as the column. */
export const STEP_ACTION_CLASS = 'h-11 w-full rounded-sm text-base';

/** Voltar and Pular por agora, under the main button. */
export const STEP_LINK_CLASS = 'h-11 rounded-sm px-5 text-base';
