import { cn } from 'cn';
import type { Route } from 'next';
import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';

/** The look of a link of an account page: a link button, in the primary. */
const AUTH_LINK_CLASS = buttonVariants({ variant: 'link' });

/**
 * The link at the top of an account page, to the other one: "Não tem
 * conta? Criar conta" on the login. The question, when there is one, is
 * text; only the label is the link.
 */
export function AuthSwitch({
  question,
  href,
  label,
}: {
  question?: string;
  href: Route;
  label: string;
}) {
  return (
    <p className="flex items-center gap-1 text-sm text-muted-foreground">
      {/* The space keeps the words apart in the text of the page. */}
      {question && `${question} `}
      <Link href={href} className={cn(AUTH_LINK_CLASS, 'px-3')}>
        {label}
      </Link>
    </p>
  );
}

/** "Esqueci a senha", on the line of the label of the password. */
export function ForgotPasswordLink() {
  return (
    <Link href="/forgot-password" className={cn(AUTH_LINK_CLASS, 'h-7 px-2')}>
      Esqueci a senha
    </Link>
  );
}
