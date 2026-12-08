import { type SearchParams, tokenOf } from '@/lib/search-params';
import { ResetPasswordForm } from './reset-password-form';

/**
 * The form of the page of the link of the reset email, with the `token` of
 * the URL. Reading it keeps the form out of the prerendered page, on
 * purpose: the form only shows with the token it sends.
 */
export async function ResetPassword({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return <ResetPasswordForm token={await tokenOf(searchParams)} />;
}
