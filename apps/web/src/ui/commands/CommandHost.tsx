import { lazy, Suspense, useEffect, useState } from 'react';

// cmdk and the palette's lists come in a chunk of their own, on first open (D-117).
// the palette searches levels by title: their titles load with it (D-121)
const CommandPalette = lazy(() => Promise.all([import('./CommandPalette'), import('@/platform/catalog/catalog').then((m) => m.loadLevelTitles())]).then(([m]) => m));
const OPEN = 'poiana:commands';

/** Opens the command palette (the adult area's search button). */
export const openCommands = () => window.dispatchEvent(new Event(OPEN));

/**
 * The adults' command palette (D-117): Ctrl+K (⌘K on a Mac) anywhere in the shell, or the search button of the adult
 * area, jumps to a game, a level, a page or a setting. Never while a child plays (`disabled` on the Play route): the
 * shortcut is not taken there, so it does nothing. Children never meet a text-search box.
 */
export function CommandHost({ disabled = false }: { disabled?: boolean }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (disabled) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'k') { e.preventDefault(); setOpen((o) => !o); }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener('keydown', onKey);
    window.addEventListener(OPEN, onOpen);
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener(OPEN, onOpen); };
  }, [disabled]);
  useEffect(() => { if (disabled) setOpen(false); }, [disabled]);
  if (!open) return null;
  return <Suspense fallback={null}><CommandPalette onClose={() => setOpen(false)} /></Suspense>;
}
