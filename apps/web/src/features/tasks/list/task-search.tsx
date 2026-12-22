import Form from 'next/form';
import { SearchIcon } from 'lucide-react';
import { cn } from 'cn';
import { Button } from '@/components/ui/button';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '@/components/ui/input-group';
import {
  DEFAULT_TASK_SORT,
  MAX_SEARCH,
  type TaskListQuery,
} from './task-list-query';
import { CONTROL_HEIGHT } from './task-list-look';

/**
 * The search of the list, by a part of the title: it goes to the list of
 * what was typed when sent, by Enter or by the button, and not at each key.
 * Keeps the status and the order, and starts from the search of the URL. The
 * field takes the width of the phone, and 260px on the computer; 44px tall
 * on the phone and 36px on the computer, as the button.
 */
export function TaskSearch({ status, q, sort }: TaskListQuery) {
  return (
    <Form action="/tasks" role="search" className="flex gap-2 max-md:w-full">
      {/* Before the search: the URL keeps the order of `taskListPath()`. */}
      {status && <input type="hidden" name="status" value={status} />}
      <InputGroup className={cn(CONTROL_HEIGHT, 'flex-1 md:w-65 md:flex-none')}>
        <InputGroupAddon>
          <SearchIcon />
        </InputGroupAddon>
        <InputGroupInput
          // A new field for each search of the URL: after a navigation, as
          // by "Limpar busca", the default value of the old one would stay.
          key={q ?? ''}
          type="search"
          name="q"
          defaultValue={q}
          maxLength={MAX_SEARCH}
          placeholder="Buscar tarefas"
          aria-label="Buscar tarefas"
        />
      </InputGroup>
      {sort !== DEFAULT_TASK_SORT && (
        <input type="hidden" name="sort" value={sort} />
      )}
      <Button
        type="submit"
        variant="outline"
        size="lg"
        className={CONTROL_HEIGHT}
      >
        Buscar
      </Button>
    </Form>
  );
}
