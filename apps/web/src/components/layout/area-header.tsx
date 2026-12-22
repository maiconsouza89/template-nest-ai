// The header of an area, of the account or of an organization: the avatar
// of 64px on the left, across the four rows of a grid; the identity (the
// name and what goes with it) and, under it, the line of the image, in the
// two rows in the middle, so that the pair stays centered by the avatar.
// Not a client module: `ImageUploadBlock`, which is one, renders the cells
// of the avatar and of the line, and reads their classes from here.

/** The cell of the avatar, with what goes over its corner. */
export const AVATAR_CELL =
  'relative col-start-1 row-span-4 row-start-1 flex self-center';

/** The cell of the line under the name: a refusal, a notice, or nothing. */
export const LINE_CELL = 'col-start-2 row-start-3 min-w-0 text-xs leading-4';

/**
 * The header of an area: `avatar` in its cell, or `image`, the block of the
 * image, which puts the cells of the avatar, with its button, and of the
 * line; and the identity, `children`, by it.
 */
export function AreaHeader({
  avatar,
  image,
  children,
}: {
  avatar: React.ReactNode;
  image?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <header className="grid grid-cols-[auto_minmax(0,1fr)] grid-rows-[1fr_auto_auto_1fr] gap-x-4">
      {image ?? <div className={AVATAR_CELL}>{avatar}</div>}
      <div className="col-start-2 row-start-2 flex min-w-0 flex-col">
        {children}
      </div>
    </header>
  );
}
