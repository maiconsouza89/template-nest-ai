import { AccountArea } from '@/features/account/account-area';

// A blocking route, with nothing in `<Suspense>`: the header, the tabs and
// the tab come in the HTML, and show without JavaScript.
export const instant = false;

export default function AccountLayout({ children }: LayoutProps<'/account'>) {
  return <AccountArea>{children}</AccountArea>;
}
