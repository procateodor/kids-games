/** The keys a cursor can stand on (`data-nav`), in the page's order. */
export const navKeys = (root: HTMLElement | null): HTMLButtonElement[] => Array.from(root?.querySelectorAll<HTMLButtonElement>('button[data-nav]') ?? []);

/**
 * The cursor of the arrow keys and of a gamepad's cross (D-197, as the Tournament's tray, D-199): the focus moves to
 * the nearest key in a direction, or to the next or the one before where the keys have no places (as in a test). With
 * the focus elsewhere it goes to the key marked `data-nav="first"`, or the first one.
 */
export function moveFocus(root: HTMLElement | null, dx: number, dy: number): void {
  const keys = navKeys(root);
  if (!keys.length) return;
  const from = keys.indexOf(document.activeElement as HTMLButtonElement);
  if (from < 0) { (keys.find((k) => k.dataset.nav === 'first') ?? keys[0]!).focus({ preventScroll: true }); return; }
  const a = keys[from]!.getBoundingClientRect();
  let best = -1;
  let least = Infinity;
  keys.forEach((key, i) => {
    if (i === from) return;
    const b = key.getBoundingClientRect();
    const x = b.left + b.width / 2 - (a.left + a.width / 2);
    const y = b.top + b.height / 2 - (a.top + a.height / 2);
    const along = dx ? x * dx : y * dy;
    if (along <= 4) return;
    const cost = along + 2 * Math.abs(dx ? y : x);
    if (cost < least) { least = cost; best = i; }
  });
  if (best < 0) {
    // no places to go by (a test), or the edge: the next key, or the one before
    if (a.width > 0) return;
    best = (from + (dx + dy > 0 ? 1 : -1) + keys.length) % keys.length;
  }
  keys[best]!.focus({ preventScroll: true });
  keys[best]!.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
}

/** The key the cursor stands on, if it is one of the root's. */
export function focused(root: HTMLElement | null): HTMLButtonElement | null {
  const at = document.activeElement;
  return at instanceof HTMLButtonElement && at.hasAttribute('data-nav') && !!root?.contains(at) ? at : null;
}
