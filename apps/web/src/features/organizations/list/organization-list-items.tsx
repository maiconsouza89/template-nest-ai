'use client';

import { CircleAlertIcon } from 'lucide-react';
import { useState, useTransition } from 'react';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { appendPage } from '../append-page';
import type { Organization } from '../organization';
import { loadMoreOrganizationsAction } from './actions';
import type { OrganizationPage } from './list-organizations.api';
import { OrganizationCards } from './organization-cards';
import { LIST_UNAVAILABLE } from './organization-pages';
import { OrganizationTable } from './organization-table';

/**
 * The organizations in sight: the first page and the ones added below it by
 * "Carregar mais", while there are more. In a table from `md` on, in a list
 * below it. The one of `activeId` has the badge "Ativa".
 */
export function OrganizationListItems({
  page,
  activeId,
}: {
  page: OrganizationPage;
  activeId?: string;
}) {
  const [organizations, setOrganizations] = useState<Organization[]>(
    page.items,
  );
  const [cursor, setCursor] = useState(page.nextCursor);
  const [failed, setFailed] = useState(false);
  const [loading, startTransition] = useTransition();

  const loadMore = (after: string) =>
    startTransition(async () => {
      // Not reached, as offline: the organizations in sight stay, with the
      // alert.
      const more = await loadMoreOrganizationsAction(after).catch(
        () => undefined,
      );
      // After an await, the updates are a transition only inside another.
      startTransition(() => {
        setFailed(!more?.ok);
        if (!more?.ok) return;
        setOrganizations((shown) =>
          appendPage(shown, more.items, ({ id }) => id),
        );
        setCursor(more.nextCursor);
      });
    });

  return (
    <>
      <div className="hidden md:block">
        <OrganizationTable organizations={organizations} activeId={activeId} />
      </div>
      <div className="md:hidden">
        <OrganizationCards organizations={organizations} activeId={activeId} />
      </div>
      {failed && (
        <Alert variant="destructive">
          <CircleAlertIcon />
          <AlertTitle>{LIST_UNAVAILABLE}</AlertTitle>
        </Alert>
      )}
      {cursor && (
        <Button
          variant="outline"
          size="lg"
          className="self-center"
          disabled={loading}
          onClick={() => loadMore(cursor)}
        >
          {loading && <Spinner data-icon="inline-start" />}
          Carregar mais
        </Button>
      )}
    </>
  );
}
