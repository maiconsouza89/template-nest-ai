import Form from 'next/form';
import { SearchIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '@/components/ui/input-group';
import { MAX_MEMBER_SEARCH, membersPath } from './member-list-query';

/**
 * The search of the members of the organization of `organizationId`, by a
 * part of the email: it goes to the tab with what was typed when sent, by
 * Enter or by the button, and not at each key. Starts from the search `q`
 * of the URL.
 */
export function MemberSearch({
  organizationId,
  q,
}: {
  organizationId: string;
  q?: string;
}) {
  return (
    <Form
      action={membersPath(organizationId)}
      role="search"
      className="flex flex-1 gap-2"
    >
      <InputGroup className="h-9 flex-1">
        <InputGroupAddon>
          <SearchIcon />
        </InputGroupAddon>
        <InputGroupInput
          type="search"
          name="q"
          defaultValue={q}
          maxLength={MAX_MEMBER_SEARCH}
          placeholder="Buscar membros"
          aria-label="Buscar membros"
        />
      </InputGroup>
      <Button type="submit" variant="outline" size="lg">
        Buscar
      </Button>
    </Form>
  );
}
