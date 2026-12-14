'use client';

import { usePathname } from 'next/navigation';
import { SECTION_TITLES, sectionOf } from './sections';

/**
 * The name of the section of the page, in the top bar. Not a heading: each
 * page has its own.
 */
export function SectionTitle() {
  const section = sectionOf(usePathname());
  if (!section) return null;
  return <span className="text-sm">{SECTION_TITLES[section]}</span>;
}
