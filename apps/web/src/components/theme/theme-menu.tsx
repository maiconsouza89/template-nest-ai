'use client';

import { Sun } from 'lucide-react';
import type { ComponentProps } from 'react';
import {
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from '@/components/ui/dropdown-menu';
import { readTheme } from '@/lib/theme/theme';
import { useTheme } from '@/lib/theme/use-theme';

const OPTIONS = [
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Escuro' },
  { value: 'system', label: 'Sistema' },
] as const;

/**
 * The item "Tema" of a menu, with the submenu of the themes: Claro, Escuro
 * and Sistema, the current one checked. A choice applies at once.
 */
export function ThemeMenu({
  container,
}: Pick<ComponentProps<typeof DropdownMenuSubContent>, 'container'>) {
  const [theme, setTheme] = useTheme();

  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger>
        <Sun />
        Tema
      </DropdownMenuSubTrigger>
      {/* In the container of the menu: in the body, it would be content
          outside every landmark. As wide as in the Figma. */}
      <DropdownMenuSubContent container={container} className="min-w-40">
        <DropdownMenuRadioGroup
          value={theme}
          onValueChange={(value: string) => setTheme(readTheme(value))}
        >
          {OPTIONS.map(({ value, label }) => (
            <DropdownMenuRadioItem key={value} value={value}>
              {label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  );
}
