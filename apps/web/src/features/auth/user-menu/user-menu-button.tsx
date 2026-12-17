'use client';

import { ChevronsUpDown, LogOut, User } from 'lucide-react';
import Link from 'next/link';
import { useRef } from 'react';
import { cn } from 'cn';
import { PersonAvatar } from '@/components/identity/person-avatar';
import {
  type PersonAccount,
  personName,
} from '@/components/identity/person-account';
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
 * The button of the account menu, at the bottom of the sidebar: the avatar
 * of two letters, the name and, below it, the email. It opens the menu
 * with the account, the theme and the sign-out. Without the account, when
 * the API did not answer, the avatar is an icon, and signing out still
 * works.
 */
export function UserMenuButton({ user }: { user?: PersonAccount }) {
  // The menu opens inside the sidebar: in the body, it would be content
  // outside every landmark.
  const container = useRef<HTMLDivElement>(null);

  return (
    <div ref={container} className="contents">
      <DropdownMenu>
        <DropdownMenuTrigger render={<SidebarMenuButton size="lg" />}>
          {/* The name comes from the content, not an `aria-label`: then the
              visible letters of the avatar need not be part of it. */}
          <span className="sr-only">
            {user ? 'Menu da conta: ' : 'Menu da conta'}
          </span>
          {user ? (
            <>
              <PersonAvatar person={user} />
              <span className="flex min-w-0 flex-1 flex-col">
                <span
                  className={cn(
                    'truncate font-medium',
                    !user.name && 'font-normal text-muted-foreground',
                  )}
                >
                  {personName(user)}
                </span>
                <span className="truncate text-[13px] text-muted-foreground">
                  {user.email}
                </span>
              </span>
            </>
          ) : (
            <Avatar aria-hidden>
              <AvatarFallback>
                <User />
              </AvatarFallback>
            </Avatar>
          )}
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
