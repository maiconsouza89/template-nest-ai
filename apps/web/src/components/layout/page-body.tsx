import { cn } from 'cn';

// The widest the content of each kind of page goes, centered in the panel.
const WIDTHS = {
  list: 'max-w-310',
  detail: 'max-w-310',
  form: 'max-w-190',
} as const;

/** The kind of a page, by which its content is wide or narrow. */
export type PageWidth = keyof typeof WIDTHS;

/**
 * The content of a page of the shell, under its `PageBar`: a column
 * centered in the panel, up to 1240px for a list or a detail, up to 760px
 * for a form, the settings or the home.
 */
export function PageBody({
  width,
  children,
}: {
  width: PageWidth;
  children: React.ReactNode;
}) {
  return (
    <div data-slot="page-body" className="p-6 md:px-8 md:pt-8 md:pb-10">
      <div className={cn('mx-auto flex w-full flex-col gap-6', WIDTHS[width])}>
        {children}
      </div>
    </div>
  );
}
