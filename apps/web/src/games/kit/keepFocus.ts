import { useLayoutEffect, useRef, type FocusEvent, type KeyboardEvent } from 'react';

/**
 * Keeps the place in a camp or a shop when the key in use goes: a thing bought or put on has no key any more, or one
 * that is off, and the focus fell back to the page, so a keyboard, a controller and a screen reader began again from
 * the top. It goes to the row the key stood in instead, which is read out as it is now and presses nothing: the key
 * after it might be the next thing to pay for. Give what it returns to the screens' box.
 */
export function useKeepFocus() {
  /** The key in use, and what it stands in from its row outwards: a price can go together with the box round it. */
  const last = useRef<{ key: HTMLElement; rows: HTMLElement[] } | null>(null);
  useLayoutEffect(() => {
    const was = last.current;
    if (!was || (was.key.isConnected && !(was.key as HTMLButtonElement).disabled)) return;
    last.current = null;
    const row = was.rows.find((r) => r.isConnected);
    if (!row) return;
    row.tabIndex = -1;
    row.focus({ preventScroll: true });
  });
  return {
    onFocus: (e: FocusEvent<HTMLElement>) => {
      const key = e.target as HTMLElement;
      const rows: HTMLElement[] = [];
      for (let n = key.closest('li') ?? key.parentElement; n && n !== e.currentTarget; n = n.parentElement) rows.push(n);
      last.current = key.tagName === 'BUTTON' ? { key, rows } : null;
    },
    onBlur: () => { last.current = null; },
  };
}

/** Escape in a camp that is open on the game's page closes it, as it does the camp's window over a game. */
export const shutOnEscape = (open: boolean, shut: () => void) => (e: KeyboardEvent<HTMLElement>): void => {
  if (!open || e.key !== 'Escape' || e.defaultPrevented) return;
  e.preventDefault();
  shut();
  // the key that opened it, which says „Închide” no more
  e.currentTarget.querySelector<HTMLElement>('[aria-expanded]')?.focus();
};
