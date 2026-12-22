import { PageBar } from '@/components/layout/page-bar';
import { PageBody } from '@/components/layout/page-body';
import type { SearchParams } from '@/lib/search-params';
import { isEditing, taskCrumbs } from '../task-page';

/**
 * The content of the page of a task: as wide as a detail, or as a form
 * when the query asks for its form (`?edit=1`).
 */
export async function TaskPageBody({
  searchParams,
  children,
}: {
  searchParams: SearchParams;
  children: React.ReactNode;
}) {
  const editing = isEditing(await searchParams);
  return <PageBody width={editing ? 'form' : 'detail'}>{children}</PageBody>;
}

/**
 * The page of a task without the task: while it loads, when it was not
 * found or could not be shown. Its bar, with the list in the breadcrumb,
 * and `children`, which tell why.
 */
export function TaskPagePlaceholder({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <PageBar crumbs={taskCrumbs()} />
      <PageBody width="detail">{children}</PageBody>
    </>
  );
}
