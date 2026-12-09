import type { Route } from 'next';
import Link from 'next/link';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardTitle } from '@/components/ui/card';

interface ConfirmCardProps {
  /** What is about to happen, from data of the API, never of the query. */
  question: string;
  /** The Server Action of the confirmation: it redirects when done. */
  action: (formData: FormData) => Promise<void>;
  /** What the action reads from the form, as `<input type="hidden">`. */
  hidden: Record<string, string>;
  /** The text of the button that confirms. */
  confirmLabel: string;
  /** Where "Voltar" goes, changing nothing: the page without the step. */
  backHref: Route;
}

/**
 * The step that asks before a destructive action: the question, the button
 * that does it and the link back. It shows in place of what it acts on, when
 * the URL asks for it.
 */
export function ConfirmCard({
  question,
  action,
  hidden,
  confirmLabel,
  backHref,
}: ConfirmCardProps) {
  return (
    <Card size="sm" className="w-full">
      <CardContent className="flex flex-col gap-3">
        <CardTitle>{question}</CardTitle>
        <form action={action} className="flex flex-wrap gap-2">
          {Object.entries(hidden).map(([name, value]) => (
            <input key={name} type="hidden" name={name} value={value} />
          ))}
          <Button type="submit" variant="destructive">
            {confirmLabel}
          </Button>
          <Link
            href={backHref}
            scroll={false}
            className={buttonVariants({ variant: 'outline' })}
          >
            Voltar
          </Link>
        </form>
      </CardContent>
    </Card>
  );
}
