import { Badge } from '@/components/ui/badge';
import { type Organization, roleBadgeLabel } from '../organization';
import { OrganizationName } from './organization-name';

/** How many members an organization has, in words: "1 membro", "3 membros". */
const memberCountLabel = (count: number) =>
  `${count} ${count === 1 ? 'membro' : 'membros'}`;

/**
 * The organizations in sight, as the phone shows them: an item of two lines
 * each, the whole of it opening the organization: the avatar, the name and
 * "Ativa" on the first, the role and how many members on the second.
 */
export function OrganizationCards({
  organizations,
  activeId,
}: {
  organizations: Organization[];
  activeId?: string;
}) {
  return (
    <ul className="flex flex-col">
      {organizations.map((organization) => (
        <li
          key={organization.id}
          className="relative flex flex-col gap-1 border-b py-3 text-sm first:pt-0"
        >
          <OrganizationName
            organization={organization}
            active={organization.id === activeId}
            stretched
          />
          <div className="flex items-center gap-2">
            <Badge variant="outline">{roleBadgeLabel(organization.role)}</Badge>
            <span>{memberCountLabel(organization.memberCount)}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}
