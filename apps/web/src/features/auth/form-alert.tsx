import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

interface FormAlertProps {
  ref: React.Ref<HTMLDivElement>;
  /** The title over the list of the invalid fields. */
  fieldsTitle: string;
  /** One line for each invalid field, with a link to it. */
  links: readonly { href: string; text: string }[];
  /** The error of the whole form, shown when no field is listed. */
  children?: React.ReactNode;
}

/**
 * The alert at the top of a form: the invalid fields, each with a link to
 * it, or else the error of the whole form. Nothing without either.
 */
export function FormAlert({
  ref,
  fieldsTitle,
  links,
  children,
}: FormAlertProps) {
  if (links.length === 0 && !children) return null;
  return (
    <Alert ref={ref} tabIndex={-1} variant="destructive">
      {links.length > 0 ? (
        <>
          <AlertTitle>{fieldsTitle}</AlertTitle>
          <AlertDescription>
            <ul>
              {links.map(({ href, text }) => (
                <li key={href}>
                  <a href={href}>{text}</a>
                </li>
              ))}
            </ul>
          </AlertDescription>
        </>
      ) : (
        children
      )}
    </Alert>
  );
}
