'use client';

import { useRef, useTransition } from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { ActiveOrganization } from '@/lib/session/active-organization-choice';
import { chooseOrganizationAction } from './actions';
import { switchDestination } from './switch-destination';

/**
 * The name of the active organization, in the header, as the button of a
 * menu with the organizations of the account, the active one checked.
 * Choosing another makes it the active one and renders the page again, or,
 * in the pages of the tasks, goes to the list.
 */
export function OrganizationSwitcher({
  organization,
  organizations,
}: {
  organization: ActiveOrganization;
  organizations: ActiveOrganization[];
}) {
  // The menu opens inside the header: in the body, it would be content
  // outside every landmark.
  const container = useRef<HTMLDivElement>(null);
  // Until the page renders with the new one, the active one is not this
  // `organization`: another choice would be compared with the old one.
  const [switching, startTransition] = useTransition();

  const choose = (organizationId: string) => {
    if (organizationId === organization.id) return;
    const form = new FormData();
    form.set('organizationId', organizationId);
    // Read when chosen: the menu does not render again as the URL changes.
    const destination = switchDestination(
      location.pathname,
      new URLSearchParams(location.search),
    );
    if (destination) form.set('redirectTo', destination);
    startTransition(() => chooseOrganizationAction(form));
  };

  return (
    <div ref={container} className="contents">
      <DropdownMenu>
        <DropdownMenuTrigger
          disabled={switching}
          render={
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-label={`Organização ativa: ${organization.name}`}
              className="max-w-40"
            />
          }
        >
          <span className="truncate">{organization.name}</span>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          container={container}
          className="w-auto max-w-64"
        >
          <DropdownMenuRadioGroup
            value={organization.id}
            onValueChange={choose}
          >
            {organizations.map(({ id, name }) => (
              <DropdownMenuRadioItem key={id} value={id} closeOnClick>
                <span className="truncate">{name}</span>
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
