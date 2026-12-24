/**
 * The focus ring shows only to someone moving through the page with the Tab key (D-133).
 *
 * A browser's own `:focus-visible` also lights up when the code moves focus after any key press: a dialog's main key
 * after a game played with the arrows, say. The product owner does not want a ring that appears on its own. So the
 * library's ring (poiana.css) waits for a mark on the page's root, and this sets it: on when Tab is pressed, off again
 * at the next press of a pointer. Tab navigation, which needs the ring to say where one is, keeps it; nothing else
 * shows one. (A game sets the mark to `pad` while a controller goes from key to key on a panel: apps/web, games/kit/gamepad.ts.)
 *
 * Call once when the app starts. Returns a function that removes the listeners (for tests).
 */
export function watchKeyboardFocus(root: HTMLElement = document.documentElement): () => void {
  const on = (e: KeyboardEvent) => { if (e.key === 'Tab' && !e.metaKey && !e.ctrlKey && !e.altKey) root.dataset.focusRing = ''; };
  const off = () => { delete root.dataset.focusRing; };
  window.addEventListener('keydown', on, true);
  window.addEventListener('pointerdown', off, true);
  return () => {
    window.removeEventListener('keydown', on, true);
    window.removeEventListener('pointerdown', off, true);
  };
}
