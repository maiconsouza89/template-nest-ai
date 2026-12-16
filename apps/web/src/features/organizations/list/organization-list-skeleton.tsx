import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table';
import {
  NewOrganizationLink,
  OrganizationListTitle,
} from './organization-list-view';
import {
  ORGANIZATION_COLUMNS,
  OrganizationTableHeader,
} from './organization-table';

const ROWS = 6;

/**
 * The list of the organizations while the API answers: the title, the link
 * to create one and the rows of the table in Skeleton. Only a picture of
 * the page, inert: what is read is that it loads.
 */
export function OrganizationListSkeleton() {
  return (
    <>
      <OrganizationListTitle>
        <NewOrganizationLink />
      </OrganizationListTitle>
      <p role="status" className="sr-only">
        Carregando…
      </p>
      <div inert>
        <Table className="table-fixed">
          <OrganizationTableHeader />
          <TableBody>
            {Array.from({ length: ROWS }, (_, row) => (
              <TableRow key={row}>
                {ORGANIZATION_COLUMNS.map(([name]) => (
                  <TableCell key={name}>
                    <Skeleton className="h-4 w-3/4" />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
