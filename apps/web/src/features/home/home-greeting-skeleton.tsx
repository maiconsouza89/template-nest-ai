import { Skeleton } from '@/components/ui/skeleton';

/** While the account is read: the blocks of the title and of the email. */
export function HomeGreetingSkeleton() {
  return (
    <div className="flex flex-col gap-1">
      <Skeleton className="h-8 w-64" />
      <Skeleton className="h-5 w-40" />
    </div>
  );
}
