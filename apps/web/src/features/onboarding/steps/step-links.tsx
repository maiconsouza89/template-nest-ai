import { cn } from 'cn';
import { ChevronLeftIcon } from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';
import { STEP_LINK_CLASS } from './step-class';

/**
 * Voltar, to the step before, and Pular por agora, to what comes after the
 * step, under its main button. Links with the look of buttons, not buttons
 * of the form: they work without JavaScript and send nothing.
 */
export function StepLinks({ back, skip }: { back: Route; skip: Route }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <Link
        href={back}
        className={cn(buttonVariants({ variant: 'ghost' }), STEP_LINK_CLASS)}
      >
        <ChevronLeftIcon data-icon="inline-start" aria-hidden />
        Voltar
      </Link>
      <Link
        href={skip}
        className={cn(buttonVariants({ variant: 'outline' }), STEP_LINK_CLASS)}
      >
        Pular por agora
      </Link>
    </div>
  );
}
