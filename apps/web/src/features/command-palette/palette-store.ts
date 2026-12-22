'use client';

import { useSyncExternalStore } from 'react';

/** What the palette lists: the pages and the actions, or the organizations. */
export type PaletteView = 'main' | 'organizations';

/** The state of the palette and of the list of the shortcuts. */
export interface PaletteState {
  open: boolean;
  view: PaletteView;
  /** The text of the field. */
  search: string;
  /** How many times the palette opened: what it found before is not kept. */
  openings: number;
  shortcutsOpen: boolean;
  /** What had the focus on opening: where it goes back on closing. */
  opener: HTMLElement | null;
  /**
   * Whether the focus goes back to `opener` on closing: not after a
   * navigation, when it follows the new page.
   */
  restoreFocus: boolean;
}

const CLOSED: PaletteState = {
  open: false,
  view: 'main',
  search: '',
  openings: 0,
  shortcutsOpen: false,
  opener: null,
  restoreFocus: true,
};

// In the module, not in a provider: the palette of the fallback and the one
// with the data of the session share it, and the palette stays open when
// one gives way to the other.
let state = CLOSED;
const listeners = new Set<() => void>();

function update(next: Partial<PaletteState>) {
  state = { ...state, ...next };
  listeners.forEach((listener) => listener());
}

/** The element with the focus, but the `<body>`, which is none. */
function focused(): HTMLElement | null {
  const element = document.activeElement;
  return element instanceof HTMLElement && element !== document.body
    ? element
    : null;
}

/** The state now, outside React. */
export const paletteState = () => state;

/**
 * Opens the palette on the pages and the actions, with the field empty;
 * closing it gives the focus to `opener`, by default what has it now.
 */
export function openPalette(opener: HTMLElement | null = focused()) {
  update({
    open: true,
    view: 'main',
    search: '',
    openings: state.openings + 1,
    opener,
    restoreFocus: true,
  });
}

/**
 * Closes the palette. With `restoreFocus: false`, as before a navigation,
 * the focus does not go back to who opened it.
 */
export function closePalette({ restoreFocus = true } = {}) {
  update({ open: false, restoreFocus });
}

/** Lists the organizations of the account, with the field empty. */
export const showOrganizations = () =>
  update({ view: 'organizations', search: '' });

/** Back to the pages and the actions, with the field empty. */
export const showMain = () => update({ view: 'main', search: '' });

/** Changes the text of the field. */
export const setSearch = (search: string) => update({ search });

/** Opens the list of the shortcuts; closing it gives the focus back. */
export const openShortcuts = (opener: HTMLElement | null = focused()) =>
  update({ shortcutsOpen: true, opener, restoreFocus: true });

export const closeShortcuts = () => update({ shortcutsOpen: false });

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The state of the palette, rendered again as it changes. */
export const usePalette = () =>
  useSyncExternalStore(subscribe, paletteState, () => CLOSED);
