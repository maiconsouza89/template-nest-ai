// The account pages: sign in, sign up, the links of an email. A narrow
// column, the same in every one of them; the group does not enter the URL.
export default function AuthLayout({ children }: LayoutProps<'/'>) {
  return <div className="mx-auto max-w-sm">{children}</div>;
}
