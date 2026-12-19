import type { Page } from '@playwright/test';

/**
 * Opens the app as a returning visitor whose offline copy was ready before (`poiana.offline.v1`, doc 11 §A.6): the
 * first visit's „ready offline” notice then never shows. That notice arrives when the precache ends, at no fixed
 * moment, and slides in and out over 400 ms; an axe scan that met it half-faded read its text as low contrast (a flaky
 * failure). Specs that scan screens use this; the notice itself is scanned, settled, in a11y.spec and launch.spec.
 */
export const returningVisit = (page: Page) => page.addInitScript(() => {
  if (!localStorage.getItem('poiana.offline.v1')) localStorage.setItem('poiana.offline.v1', 'e2e');
});
