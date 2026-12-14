import Link from 'next/link';

/**
 * The symbol of Andaime, in the color of the primary token, with the name:
 * the Logo component of the Figma (node 52:5). A link to the home.
 */
export function Logo() {
  return (
    <Link href="/" className="flex w-fit items-center gap-2">
      <svg
        aria-hidden
        width="24"
        height="24"
        viewBox="0 0 24 24"
        className="shrink-0 fill-primary"
      >
        <path d="M3 1.5H6V22.5H3V1.5ZM18 1.5H21V22.5H18V1.5ZM6 4.5H18V7.5H6V4.5ZM6 16.5H18V19.5H6V16.5Z" />
      </svg>
      <span className="text-lg font-semibold">Andaime</span>
    </Link>
  );
}
