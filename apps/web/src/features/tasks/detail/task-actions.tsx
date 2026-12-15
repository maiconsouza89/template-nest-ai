import type { SearchParams } from '@/lib/search-params';
import { isEditing } from '../task-page';

/**
 * The actions of the header of the page, `children`, only when the task is
 * read: its form (`?edit=1`) has its own.
 */
export async function TaskActions({
  searchParams,
  children,
}: {
  searchParams: SearchParams;
  children: React.ReactNode;
}) {
  return isEditing(await searchParams) ? null : children;
}
