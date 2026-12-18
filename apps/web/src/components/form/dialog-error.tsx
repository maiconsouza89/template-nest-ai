import { CircleAlertIcon } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

/**
 * Why the action of a dialog was refused, inside it, under `title`:
 * nothing without an `error`.
 */
export function DialogError({
  title,
  error,
}: {
  title: string;
  error: string | undefined;
}) {
  if (!error) return null;
  return (
    <Alert variant="destructive">
      <CircleAlertIcon />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>{error}</AlertDescription>
    </Alert>
  );
}
