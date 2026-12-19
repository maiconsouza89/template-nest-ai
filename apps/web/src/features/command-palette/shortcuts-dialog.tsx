'use client';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Kbd } from '@/components/ui/kbd';
import { closeShortcuts, paletteState, usePalette } from './palette-store';

/** Each shortcut, with its keys: both systems, as in the Figma. */
const SHORTCUTS = [
  { label: 'Abrir a paleta de comandos', keys: ['⌘K', 'Ctrl+K'] },
  { label: 'Nova tarefa', keys: ['C'] },
  { label: 'Mostrar os atalhos', keys: ['?'] },
  { label: 'Recolher o menu lateral', keys: ['⌘B', 'Ctrl+B'] },
];

/**
 * "Atalhos do teclado": the shortcuts of the keyboard, each with what it
 * does, opened by ?. Closing it gives the focus back to who had it.
 */
export function ShortcutsDialog() {
  const { shortcutsOpen } = usePalette();
  return (
    <Dialog
      open={shortcutsOpen}
      onOpenChange={(open) => {
        if (!open) closeShortcuts();
      }}
    >
      <DialogContent
        finalFocus={() => paletteState().opener ?? true}
        className="motion-reduce:animate-none!"
      >
        <DialogHeader>
          <DialogTitle>Atalhos do teclado</DialogTitle>
        </DialogHeader>
        <dl className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-3">
          {SHORTCUTS.map(({ label, keys }) => (
            <div key={label} className="contents">
              <dt>{label}</dt>
              <dd className="flex justify-end gap-1">
                {keys.map((key) => (
                  <Kbd key={key}>{key}</Kbd>
                ))}
              </dd>
            </div>
          ))}
        </dl>
      </DialogContent>
    </Dialog>
  );
}
