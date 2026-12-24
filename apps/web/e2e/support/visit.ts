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

/**
 * A child who has played before: one run in the record. Until the first run the games' pages are a single column, with
 * no counters, league, goal or quests beside it; specs that look at whole pages use this, so those are looked at too.
 */
export const playedBefore = (page: Page) => page.addInitScript(() => {
  const key = 'poiana.gamification.v1';
  if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ state: { data: { stats: { bestLength: 5, bestCombo: 0, foodTotal: 3, powerUpsTotal: 0, playMs: 30_000, runs: 1, wins: 0 } } }, version: 2 }));
});
