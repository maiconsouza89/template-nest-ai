import type { SearchParams } from './notices';
import { VerifyEmailForm } from './verify-email-form';

/**
 * The form of the page of the link of the verification email, with the
 * `token` of the URL. Reading it keeps the form out of the prerendered
 * page, on purpose: the button only shows with the token it sends.
 */
export async function VerifyEmail({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const { token } = await searchParams;
  return <VerifyEmailForm token={typeof token === 'string' ? token : ''} />;
}
