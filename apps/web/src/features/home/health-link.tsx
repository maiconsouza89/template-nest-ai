import { ArrowRight } from 'lucide-react';
import Link from 'next/link';

/** The card that leads to the health of the API. */
export function HealthLink() {
  return (
    <Link
      href="/health"
      className="flex items-center gap-4 rounded-lg border p-4 transition-colors outline-none hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <span className="flex min-w-0 flex-1 flex-col gap-1 text-sm">
        <span className="font-medium">Ver a saúde da API</span>
        <span className="text-muted-foreground">
          Mostra se a API está no ar e responde.
        </span>
      </span>
      <ArrowRight aria-hidden className="size-4 shrink-0" />
    </Link>
  );
}
