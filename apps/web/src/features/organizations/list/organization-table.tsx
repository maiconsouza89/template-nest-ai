import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { type Organization, roleBadgeLabel } from '../organization';
import { OrganizationName } from './organization-name';

/** The columns of the table, with their widths, as in the design. */
export const ORGANIZATION_COLUMNS = [
  ['Organização', undefined],
  ['Seu papel', 'w-40'],
  ['Membros', 'w-28'],
] as const;

/** The header of the table of the organizations: also the one of the skeleton. */
export function OrganizationTableHeader() {
  return (
    <TableHeader>
      <TableRow>
        {ORGANIZATION_COLUMNS.map(([name, width]) => (
          <TableHead key={name} className={width}>
            {name}
          </TableHead>
        ))}
      </TableRow>
    </TableHeader>
  );
}

/**
 * The organizations in sight, a row each, as the computer shows them: the
 * name, a link to the organization, the role of the account in it and how
 * many members it has. The one of `activeId` has the badge "Ativa".
 */
export function OrganizationTable({
  organizations,
  activeId,
}: {
  organizations: Organization[];
  activeId?: string;
}) {
  return (
    <Table className="table-fixed">
      <OrganizationTableHeader />
      <TableBody>
        {organizations.map((organization) => (
          <TableRow key={organization.id}>
            <TableCell>
              <OrganizationName
                organization={organization}
                active={organization.id === activeId}
              />
            </TableCell>
            <TableCell>
              <Badge variant="outline">
                {roleBadgeLabel(organization.role)}
              </Badge>
            </TableCell>
            <TableCell>{organization.memberCount}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
