import { OutsideAppLayout } from '@/features/shell/outside-app-layout';

// The account pages: sign in, sign up, the links of an email. Outside the
// shell, in a narrow column, the same in every one of them; the group does
// not enter the URL.
export default function AuthLayout({ children }: LayoutProps<'/'>) {
  return (
    <OutsideAppLayout>
      <div className="w-full max-w-sm">{children}</div>
    </OutsideAppLayout>
  );
}
