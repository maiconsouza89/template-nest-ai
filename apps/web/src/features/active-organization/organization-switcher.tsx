'use client';

import { ChevronsUpDown, Plus, Settings } from 'lucide-react';
import Link from 'next/link';
import { useRef, useTransition } from 'react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { SidebarMenuButton } from '@/components/ui/sidebar';
import type { ActiveOrganization } from '@/lib/session/active-organization-choice';
import { chooseOrganizationAction } from './actions';
import { organizationInitials } from './organization-initials';
import { switchDestination } from './switch-destination';

/** The items of the menu are 32px high, as in the frames of the design. */
const ITEM = 'h-8';

/**
 * The active organization, at the top of the sidebar, as the button of a
 * menu with the organizations of the account, the active one checked, and
 * the shortcuts to create one and to manage them. Without an organization,
 * the menu has only the shortcuts. Choosing another organization makes it
 * the active one and renders the page again, or, in the pages of the tasks,
 * goes to the list.
 */
export function OrganizationSwitcher({
  organization,
  organizations = [],
}: {
  organization?: ActiveOrganization;
  organizations?: ActiveOrganization[];
}) {
  // The menu opens inside the sidebar: in the body, it would be content
  // outside every landmark.
  const container = useRef<HTMLDivElement>(null);
  // Until the page renders with the new one, the active one is not this
  // `organization`: another choice would be compared with the old one.
  const [switching, startTransition] = useTransition();

  const choose = (organizationId: string) => {
    if (organizationId === organization?.id) return;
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
          render={<SidebarMenuButton size="lg" />}
        >
          {/* The name of the button comes from its content: the prefix,
              only for the screen readers, then the name in sight. The
              letters of the avatar repeat the name, so they are left out. */}
          <span className="sr-only">Organização ativa: </span>
          <Avatar aria-hidden="true" className="rounded-lg after:rounded-lg">
            <AvatarFallback className="rounded-lg">
              {organization ? organizationInitials(organization.name) : '—'}
            </AvatarFallback>
          </Avatar>
          <span className="min-w-0 flex-1 truncate font-medium">
            {organization?.name ?? 'Sem organização'}
          </span>
          <ChevronsUpDown className="ml-auto" />
        </DropdownMenuTrigger>
        <DropdownMenuContent container={container} className="min-w-56">
          {organization && (
            <>
              <DropdownMenuGroup>
                <DropdownMenuLabel>Organizações</DropdownMenuLabel>
                <DropdownMenuRadioGroup
                  value={organization.id}
                  onValueChange={choose}
                >
                  {organizations.map(({ id, name }) => (
                    <DropdownMenuRadioItem
                      key={id}
                      value={id}
                      closeOnClick
                      className={ITEM}
                    >
                      <span className="truncate">{name}</span>
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
            </>
          )}
          <DropdownMenuItem
            className={ITEM}
            render={<Link href="/organizations/new" />}
          >
            <Plus />
            Criar organização
          </DropdownMenuItem>
          <DropdownMenuItem
            className={ITEM}
            render={<Link href="/organizations" />}
          >
            <Settings />
            Gerenciar organizações
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
