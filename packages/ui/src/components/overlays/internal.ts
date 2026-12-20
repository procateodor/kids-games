import * as React from 'react';

/** Internal helpers for the overlays group (not exported from the barrel). */

/** Point several refs (a forwarded one and a local one) at the same node. */
export function composeRefs<T>(...refs: Array<React.Ref<T> | undefined>): React.RefCallback<T> {
  return (node) => {
    for (const ref of refs) {
      if (typeof ref === 'function') ref(node);
      else if (ref) (ref as React.RefObject<T | null>).current = node;
    }
  };
}

/** A media query, read on the client and kept in sync (false on the server). */
export function useMediaQuery(query: string): boolean {
  const subscribe = React.useCallback((onChange: () => void) => {
    const list = window.matchMedia(query);
    list.addEventListener('change', onChange);
    return () => list.removeEventListener('change', onChange);
  }, [query]);
  return React.useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false);
}

/**
 * The entrance shared by floating surfaces (popover, menu, hover card, tooltip): a short fade in place, the arrow with
 * it from the first frame (product owner: a zoom or a slide carried the arrow sideways while the card grew).
 */
export const floatingMotion =
  // opacity only (`float-in` / `float-out` in poiana.css): the shared `animate-in` also runs a transform, which put the
  // card on its own layer while it played and snapped the arrow by a pixel or two when it ended
  'data-[state=open]:animate-float-in data-[state=delayed-open]:animate-float-in data-[state=instant-open]:animate-float-in data-[state=closed]:animate-float-out';

/** The round close key shared by dialogs, sheets, alerts and toasts: quiet, 44 px, grey X. */
export const closeKeyClass =
  'inline-flex size-11 shrink-0 items-center justify-center rounded-xl text-subtle transition-[background-color,color,scale] duration-150 hover:bg-muted hover:text-foreground active:scale-90 [&_svg]:size-6 [&_svg]:stroke-[3]';

/**
 * Focus goes back where it was. Radix returns focus to a dialog's own trigger, so a dialog opened from state (a key
 * elsewhere, a shortcut, a row in a list) used to drop focus on the page's body when it closed. `useOpener` gives a
 * marker to render inside the panel (it notes what had focus as the panel first renders, before anything inside takes
 * it) and the `onCloseAutoFocus` that hands focus back to that element if it is still on the page.
 */
export function useOpener(onCloseAutoFocus?: (event: Event) => void) {
  const opener = React.useRef<HTMLElement | null>(null);
  const restore = (event: Event) => {
    onCloseAutoFocus?.(event);
    const el = opener.current;
    opener.current = null;
    if (event.defaultPrevented || !el?.isConnected) return;
    event.preventDefault();
    el.focus();
  };
  return { opener, restore };
}

/** Rendered inside an overlay's panel: remembers what had focus when the panel opened (see `useOpener`). */
export function OpenerMark({ openerRef }: { openerRef: React.RefObject<HTMLElement | null> }) {
  React.useState(() => {
    const active = document.activeElement;
    openerRef.current = active instanceof HTMLElement && active !== document.body ? active : null;
    return null;
  });
  return null;
}
