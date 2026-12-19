import { cn } from 'cn';
import type { ReactNode } from 'react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Logo } from './logo';

const BRAND_TITLE_ID = 'auth-brand-title';

// The tasks of the preview of the brand panel: a picture, not data.
const PREVIEW_TASKS = [
  {
    title: 'Revisar contrato do fornecedor',
    initials: 'AS',
    dot: 'bg-primary',
  },
  {
    title: 'Preparar relatório mensal',
    initials: 'BL',
    dot: 'border border-muted-foreground',
  },
  {
    title: 'Configurar o domínio de email',
    initials: 'DR',
    dot: 'bg-success',
  },
];

/**
 * A list of tasks drawn on the brand panel. Decoration: hidden from screen
 * readers, which would read made-up tasks.
 */
function TaskPreview() {
  return (
    <div
      aria-hidden
      className="flex w-110 max-w-full flex-col gap-2 rounded-xl bg-background p-4 text-foreground shadow-[0_8px_24px_-4px_rgb(17_15_13/0.16),0_2px_6px_-2px_rgb(17_15_13/0.16)]"
    >
      <div className="flex items-start gap-2">
        <span className="flex-1 text-sm font-medium">Tarefas da Acme Ltda</span>
        <span className="text-xs text-muted-foreground">12</span>
      </div>
      {PREVIEW_TASKS.map(({ title, initials, dot }) => (
        <div
          key={title}
          className="flex h-10 items-center gap-3 rounded-md bg-muted px-3"
        >
          <span className={cn('size-2 shrink-0 rounded-full', dot)} />
          <span className="flex-1 truncate text-[13px] leading-5">{title}</span>
          <Avatar size="sm">
            <AvatarFallback>{initials}</AvatarFallback>
          </Avatar>
        </div>
      ))}
    </div>
  );
}

/**
 * The left half of an account page on a computer: the primary color with a
 * thin grid, the logo, the title, what Andaime is and the preview. Named by
 * its title, which is not a heading: the heading of the page is the one of
 * the form.
 */
function BrandPanel() {
  return (
    <aside
      aria-labelledby={BRAND_TITLE_ID}
      className="relative hidden w-1/2 shrink-0 flex-col gap-10 overflow-hidden bg-primary px-16 py-10 text-primary-foreground min-[900px]:flex"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,transparent_47px,currentColor_47px),linear-gradient(to_bottom,transparent_47px,currentColor_47px)] bg-size-[48px_48px] opacity-[0.06]"
      />
      <Logo onPrimary className="relative" />
      <div className="relative flex flex-1 flex-col justify-center gap-8">
        <p
          id={BRAND_TITLE_ID}
          className="max-w-130 text-[40px] leading-11 font-semibold tracking-[-0.02em]"
        >
          O que o time precisa fazer, num lugar só.
        </p>
        <p className="max-w-130 text-base">
          Tarefas com responsável e prazo, organizações com papéis e convites.
          Tudo em português, do celular ao computador.
        </p>
        <TaskPreview />
      </div>
    </aside>
  );
}

interface AuthFrameProps {
  /** At the top of the column: the link to the other account page. */
  aside?: ReactNode;
  /** The brand panel at the left, from 900px. Without it, only the column. */
  brand?: boolean;
  children: ReactNode;
}

/**
 * The frame of the pages outside the shell that ask something of the user
 * (the account pages, the getting started): from 900px, the brand panel and
 * the column of the content side by side; under it, or with
 * `brand={false}`, only the column, with the logo at the top. The content
 * stays in a column of up to 380px, centered on a computer.
 */
export function AuthFrame({ aside, brand = true, children }: AuthFrameProps) {
  return (
    <div className="flex min-h-svh">
      {brand && <BrandPanel />}
      <div className="flex min-w-0 flex-1 flex-col px-6 pt-4 pb-6 min-[900px]:p-10">
        <header className="flex min-h-8 flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <Logo className={cn(brand && 'min-[900px]:hidden')} />
          {aside && <div className="ml-auto">{aside}</div>}
        </header>
        <main className="flex flex-1 flex-col items-center pt-10 min-[900px]:justify-center min-[900px]:pt-0">
          <div className="w-full max-w-95">{children}</div>
        </main>
      </div>
    </div>
  );
}
