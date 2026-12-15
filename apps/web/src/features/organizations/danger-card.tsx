import { useId } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from '@/components/ui/card';

/**
 * The `id` of the card of transferring the ownership: the dialog of
 * leaving links to it.
 */
export const TRANSFER_CARD_ID = 'transfer-ownership';

/**
 * A card of the tab Danger zone: its title, what it does, and what goes
 * under them, as the button that opens its dialog. A region named by its
 * title.
 */
export function DangerCard({
  id,
  title,
  description,
  children,
}: {
  id?: string;
  title: string;
  description: React.ReactNode;
  children?: React.ReactNode;
}) {
  const headingId = useId();
  return (
    <Card id={id} role="region" aria-labelledby={headingId}>
      <CardHeader className={children ? 'border-b' : undefined}>
        <h2
          id={headingId}
          className="font-heading text-base leading-snug font-medium"
        >
          {title}
        </h2>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      {children && <CardContent>{children}</CardContent>}
    </Card>
  );
}
