'use client';

import { ChevronsUpDown, LogOut, User } from 'lucide-react';
import Link from 'next/link';
import { useRef } from 'react';
import { ThemeMenu } from '@/components/theme/theme-menu';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { SidebarMenuButton } from '@/components/ui/sidebar';
import { logout } from './actions';

/**
 * The button of the account menu, at the bottom of the sidebar: the avatar,
 * with the initial of the email, and the email. It opens the menu with the
 * account, the theme and the sign-out. Without the email, when the API did not answer,
 * the avatar is an icon, and signing out still works.
 */
export function UserMenuButton({ email }: { email?: string }) {
  // The menu opens inside the sidebar: in the body, it would be content
  // outside every landmark.
  const container = useRef<HTMLDivElement>(null);

  return (
    <div ref={container} className="contents">
      <DropdownMenu>
        <DropdownMenuTrigger render={<SidebarMenuButton size="lg" />}>
          <Avatar aria-hidden>
            <AvatarFallback>
              {email ? email[0].toUpperCase() : <User />}
            </AvatarFallback>
          </Avatar>
          {/* The name comes from the content, not an `aria-label`: then the
              visible initial need not be part of it. */}
          <span className="sr-only">
            {email ? 'Menu da conta: ' : 'Menu da conta'}
          </span>
          {email && <span className="flex-1 truncate">{email}</span>}
          <ChevronsUpDown className="ml-auto" />
        </DropdownMenuTrigger>
        <DropdownMenuContent
          side="top"
          container={container}
          className="min-w-56"
        >
          <DropdownMenuItem render={<Link href="/account" />}>
            <User />
            Conta
          </DropdownMenuItem>
          <ThemeMenu container={container} />
          <DropdownMenuSeparator />
          <form action={logout}>
            <DropdownMenuItem
              nativeButton
              render={<button type="submit" className="w-full" />}
            >
              <LogOut />
              Sair
            </DropdownMenuItem>
          </form>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
