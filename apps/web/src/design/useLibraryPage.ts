import { useEffect } from 'react';
import { isThemeId, switchWithoutTransitions } from '@poiana/ui';
import { useSettings } from '@/platform/settings/settingsStore';

/**
 * A page built wholly on @poiana/ui (D-127, D-128): while it is shown, the page's ground is the library's (ui.css
 * `html[data-ui-page]`), the brand theme sits on <html> and `data-ui` on <body>, so what Radix puts in a portal (menus,
 * popovers, dialogs) gets the theme and the library's reset too. Everything is taken off again when the page goes.
 */
export function useLibraryPage(): void {
  const brand = useSettings((s) => s.brand);
  useEffect(() => {
    const html = document.documentElement;
    html.setAttribute('data-ui-page', '');
    document.body.setAttribute('data-ui', '');
    return () => { html.removeAttribute('data-ui-page'); html.removeAttribute('data-brand'); document.body.removeAttribute('data-ui'); };
  }, []);
  useEffect(() => {
    const html = document.documentElement;
    const id = isThemeId(brand) ? brand : 'poiana';
    if (html.dataset.brand !== id) switchWithoutTransitions(() => { html.dataset.brand = id; });
  }, [brand]);
}
