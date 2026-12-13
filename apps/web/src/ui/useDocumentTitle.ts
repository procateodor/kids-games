import { useEffect } from 'react';

/**
 * The tab's title while a screen is shown: the same titles the static pages ship (shell `seo.*`, the games' `seo`;
 * scripts/write-static-pages.mjs), so a client-side navigation leaves the tab, the history and a bookmark named after
 * the page that is open. Re-runs when the language changes the words. Nothing is restored on unmount: the next screen
 * sets its own.
 */
export function useDocumentTitle(title: string | undefined) {
  useEffect(() => { if (title) document.title = title; }, [title]);
}
