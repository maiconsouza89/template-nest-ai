'use client';

import { ChevronDownIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useRef } from 'react';
import { cn } from 'cn';
import { buttonVariants } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  sortLabel,
  TASK_SORTS,
  type TaskListQuery,
  type TaskSort as Sort,
  taskListPath,
} from './task-list-query';
import { CONTROL_HEIGHT } from './task-list-look';

/**
 * The order of the list, as the button of a menu with the three orders,
 * the one of now checked. Choosing another goes to the list in it, keeping
 * the status and the search, from its first page. The button is 44px tall on
 * the phone and 36px on the computer.
 */
export function TaskSort({ status, q, sort }: TaskListQuery) {
  const router = useRouter();
  // The menu opens inside the page: in the body, it would be content
  // outside every landmark. The container is a box of its own: with
  // `contents`, what the open menu renders would be items of the toolbar,
  // each with its gap, and would push the search.
  const container = useRef<HTMLDivElement>(null);
  return (
    <div ref={container} className="self-start md:ml-auto md:self-auto">
      <DropdownMenu>
        <DropdownMenuTrigger
          className={cn(
            buttonVariants({ variant: 'outline', size: 'lg' }),
            CONTROL_HEIGHT,
          )}
          // What the button is for, then the order in sight.
          aria-label={`Ordenação: ${sortLabel(sort)}`}
        >
          {sortLabel(sort)}
          <ChevronDownIcon data-icon="inline-end" />
        </DropdownMenuTrigger>
        <DropdownMenuContent
          container={container}
          align="end"
          className="w-auto min-w-40"
        >
          <DropdownMenuRadioGroup
            value={sort}
            onValueChange={(chosen: Sort) => {
              if (chosen !== sort) {
                router.push(taskListPath({ status, q, sort: chosen }));
              }
            }}
          >
            {TASK_SORTS.map((option) => (
              <DropdownMenuRadioItem
                key={option}
                value={option}
                closeOnClick
                className="h-8"
              >
                {sortLabel(option)}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
