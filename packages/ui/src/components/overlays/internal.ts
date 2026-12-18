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

/** The entrance shared by floating surfaces (popover, menu, hover card, tooltip): a springy zoom from the trigger side. */
export const floatingMotion =
  'origin-(--radix-popper-transform-origin) data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-90 data-[state=open]:duration-200 data-[state=open]:ease-spring ' +
  'data-[state=delayed-open]:animate-in data-[state=delayed-open]:fade-in-0 data-[state=delayed-open]:zoom-in-90 data-[state=delayed-open]:duration-200 data-[state=delayed-open]:ease-spring ' +
  'data-[state=instant-open]:animate-in data-[state=instant-open]:fade-in-0 data-[state=instant-open]:zoom-in-90 data-[state=instant-open]:duration-200 data-[state=instant-open]:ease-spring ' +
  'data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=closed]:duration-100 data-[state=closed]:ease-out ' +
  'data-[side=bottom]:slide-in-from-top-2 data-[side=top]:slide-in-from-bottom-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2';

/** The round close key shared by dialogs, sheets, alerts and toasts: quiet, 44 px, grey X. */
export const closeKeyClass =
  'inline-flex size-11 shrink-0 items-center justify-center rounded-xl text-subtle transition-[background-color,color,scale] duration-150 hover:bg-muted hover:text-foreground active:scale-90 [&_svg]:size-6 [&_svg]:stroke-[3]';
