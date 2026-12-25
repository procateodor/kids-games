import { useCallback, useEffect, useState } from 'react';
import { useLate } from '../late';

// cmdk and the palette's lists come in a chunk of their own, on first open (D-117).
/** Brings the palette's code (it is asked for as a finger or the mouse comes to its key, so it is mostly there on the press). */
export const loadCommands = () => import('./CommandPalette');
const OPEN = 'poiana:commands';
/**
 * A sheet or a question over the page: what is behind it is still, the shortcut too. (The palette came up over the open
 * settings without the focus, Escape closed the settings under it, and then nothing on the page could be pressed.)
 */
const covered = () => document.querySelector(':is([data-slot="sheet-content"], [data-slot="alert-dialog-content"])[data-state="open"]') !== null;

/** Opens the command palette (the adult area's search button). */
export const openCommands = () => window.dispatchEvent(new Event(OPEN));

/**
 * The adults' command palette (D-117): Ctrl+K (⌘K on a Mac) anywhere in the shell, or the search button of the adult
 * area, jumps to a page or a setting. Never while a child plays (`disabled`): the shortcut is not taken there, so it
 * does nothing. Children never meet a text-search box.
 */
export function CommandHost({ disabled = false }: { disabled?: boolean }) {
  const [open, setOpen] = useState(false);
  const { Part: CommandPalette, ask } = useLate(loadCommands);
  useEffect(() => { if (open && !CommandPalette) void ask().then((came) => { if (!came) setOpen(false); }); }, [open, CommandPalette, ask]);
  useEffect(() => {
    if (disabled) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'k') { e.preventDefault(); if (!covered()) setOpen((o) => !o); }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener('keydown', onKey);
    window.addEventListener(OPEN, onOpen);
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener(OPEN, onOpen); };
  }, [disabled]);
  useEffect(() => { if (disabled) setOpen(false); }, [disabled]);
  // it stays once opened, so it can sink away as it closes (it vanished at once); going to another page takes it at once,
  // so the focus it hands back never lands after the new page has taken it
  const [kept, setKept] = useState(false);
  if (open && !kept) setKept(true);
  const close = useCallback(() => setOpen(false), []);
  const leave = useCallback(() => { setOpen(false); setKept(false); }, []);
  if (disabled || !CommandPalette || !(open || kept)) return null;
  return <CommandPalette open={open} onClose={close} onLeave={leave} />;
}
