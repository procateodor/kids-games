import { test, expect, type Page } from '@playwright/test';
import { seriousViolations as axe } from '../support/axe';
import { fromNetwork, identity, passGate, platformOnly, signIn, verifiedAdult } from './support';

/** Doc 11 §C.9 for the adult area: axe on each screen, in both languages and the three themes. */
platformOnly();

const seed = (page: Page, theme: string, locale: string) => page.addInitScript(([t, l]) => {
  localStorage.setItem('poiana.settings.v1', JSON.stringify({ state: { theme: t, locale: l, welcomed: true, classroomPromptSeen: true }, version: 1 }));
}, [theme, locale]);

const SIGNED_OUT: Array<[string, string]> = [['sign-in', '/cont/autentificare'], ['create', '/cont/creare'], ['reset', '/cont/resetare']];

for (const locale of ['ro', 'en'] as const) {
  for (const theme of ['light', 'dark', 'contrast'] as const) {
    test(`axe: gate and signed-out screens (${locale}, ${theme})`, async ({ page }) => {
      await fromNetwork(page, identity().forwarded);
      await seed(page, theme, locale);
      await page.goto('/cont');
      await expect(page.getByTestId('adult-gate')).toBeVisible();
      await expect(page.locator('html')).toHaveAttribute('lang', locale);
      expect(await axe(page), 'gate').toEqual([]);
      await passGate(page);
      for (const [name, path] of SIGNED_OUT) {
        await page.evaluate((p) => { history.pushState({}, '', p); dispatchEvent(new PopStateEvent('popstate')); }, path);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        if (name === 'create') await page.getByRole('button', { name: /Creează contul|Create the account/ }).click();   // with its errors
        expect(await axe(page), name).toEqual([]);
      }
    });

    test(`axe: account and security (${locale}, ${theme})`, async ({ page, request }) => {
      const me = identity();
      await verifiedAdult(request, { ...me, locale });
      await fromNetwork(page, me.forwarded);
      await seed(page, theme, locale);
      await signIn(page, me.email);
      await expect(page.getByTestId('account-hello')).toBeVisible();
      expect(await axe(page), 'account').toEqual([]);
      await page.getByRole('link', { name: /Al doilea factor|second factor/i }).click();
      await expect(page.getByTestId('two-factor-state')).toBeVisible();
      expect(await axe(page), 'security').toEqual([]);
    });
  }
}
