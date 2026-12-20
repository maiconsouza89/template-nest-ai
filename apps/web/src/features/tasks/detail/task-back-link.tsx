import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';
import { cn } from 'cn';

/**
 * "Voltar às tarefas", the way back to the list on the phone, where the
 * breadcrumb does not show: at the top of the content, on its own line
 * before the actions, 44px tall to tap. Not on the computer: the breadcrumb
 * is it there.
 */
export function TaskBackLink() {
  return (
    <div className="basis-full md:hidden">
      <Link
        href="/tasks"
        className={cn(buttonVariants({ variant: 'link' }), 'h-11 px-0')}
      >
        Voltar às tarefas
      </Link>
    </div>
  );
}
