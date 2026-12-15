import Form from 'next/form';
import { SearchIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '@/components/ui/input-group';
import {
  DEFAULT_TASK_SORT,
  MAX_SEARCH,
  type TaskListFilter,
} from './task-list-query';

/**
 * The search of the list, by a part of the title: it goes to the list of
 * what was typed when sent, by Enter or by the button, and not at each key.
 * Keeps the tab and the order, and starts from the search of the URL; goes
 * back to the first page.
 */
export function TaskSearch({ status, q, sort }: TaskListFilter) {
  return (
    <Form action="/tasks" role="search" className="flex flex-1 gap-2">
      {/* Before the search: the URL keeps the order of `taskListPath()`. */}
      {status && <input type="hidden" name="status" value={status} />}
      <InputGroup className="h-9 flex-1">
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
      <Button type="submit" variant="outline" size="lg">
        Buscar
      </Button>
    </Form>
  );
}
