import { useEffect } from 'react';
import { isThemeId, switchWithoutTransitions } from '@poiana/ui';
import { useSettings } from '@/platform/settings/settingsStore';

/** How many library pages stand on the screen. */
let shown = 0;

/**
 * A page built wholly on @poiana/ui (D-127, D-128): while it is shown, the page's ground is the library's (ui.css
 * `html[data-ui-page]`), the brand theme sits on <html> and `data-ui` on <body>, so what Radix puts in a portal (menus,
 * popovers, dialogs) gets the theme and the library's reset too. Everything is taken off again when the page goes, unless the next one is of the
 * library too: taken off and put back in the same moment, it made the browser style the whole new page twice over.
 *
 * `fluid` (D-176): the page's type and spacing grow with a very large screen (ui.css `html[data-fluid]`), so a 4K or 8K
 * monitor shows the page at a readable size instead of a narrow strip. The pages ask for it; the play screen does not
 * (its board sizes itself). theme-init.js sets it before the first paint on every address but play's, so a large screen
 * does not see the page jump; this keeps it in step as the app moves between pages. The same script puts the theme and the
 * ground on for the landing, the games' pages, „Cine se joacă?” and play, so that the first page is not styled twice.
 */
export function useLibraryPage({ fluid = false }: { fluid?: boolean } = {}): void {
  const brand = useSettings((s) => s.brand);
  useEffect(() => {
    const html = document.documentElement;
    shown++;
    html.setAttribute('data-ui-page', '');
    document.body.setAttribute('data-ui', '');
    return () => {
      shown--;
      // (the next page's own effects run right after this, before any microtask)
      queueMicrotask(() => {
        if (shown) return;
        html.removeAttribute('data-ui-page'); html.removeAttribute('data-brand'); document.body.removeAttribute('data-ui');
      });
    };
  }, []);
  useEffect(() => {
    const html = document.documentElement;
    if (fluid) html.setAttribute('data-fluid', '');
    else html.removeAttribute('data-fluid');
  }, [fluid]);
  useEffect(() => {
    const html = document.documentElement;
    const id = isThemeId(brand) ? brand : 'poiana';
    if (html.dataset.brand !== id) switchWithoutTransitions(() => { html.dataset.brand = id; });
  }, [brand]);
}
