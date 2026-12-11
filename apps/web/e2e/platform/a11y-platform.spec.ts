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
      // Without a plan: the locked levels on the game's page and the sheet of a locked level (doc 18 §7).
      await page.goto('/jocuri/drumul-lui-tup');
      await page.getByRole('tab').last().click();
      await expect(page.getByTestId('lock-badge').first()).toBeVisible();
      expect(await axe(page), 'locked levels').toEqual([]);
      await page.goto('/joaca/drumul-lui-tup/nav-13');
      await expect(page.getByTestId('locked-sheet')).toBeVisible();
      expect(await axe(page), 'locked sheet').toEqual([]);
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
      await page.evaluate(() => { history.pushState({}, '', '/planuri'); dispatchEvent(new PopStateEvent('popstate')); });
      await expect(page.getByTestId('plan-family')).toBeVisible();
      expect(await axe(page), 'plans').toEqual([]);
      await page.getByTestId('start-trial').click();
      await expect(page.getByTestId('offline-pack')).toBeVisible();
      expect(await axe(page), 'plans with the trial and the pack').toEqual([]);
      const go = (path: string) => page.evaluate((p) => { history.pushState({}, '', p); dispatchEvent(new PopStateEvent('popstate')); }, path);
      await go('/cont/abonament');
      await expect(page.getByText(/^(Nu ai un abonament\.|You have no subscription\.)$/)).toBeVisible();
      expect(await axe(page), 'subscription').toEqual([]);
      await go('/cont/date');
      await expect(page.getByTestId('danger-zone')).toBeVisible();
      expect(await axe(page), 'my data').toEqual([]);
      await page.getByTestId('danger-zone').getByRole('button').click();
      await expect(page.getByRole('alertdialog')).toBeVisible();
      expect(await axe(page), 'deletion dialog').toEqual([]);
      await page.keyboard.press('Escape');
      await go('/planuri/scoala');
      await page.getByRole('button', { name: /^(Trimite cererea|Send the request)$/ }).click();   // with its errors
      await expect(page.getByText(/^(Completează acest câmp\.|Fill in this field\.)$/).first()).toBeVisible();
      expect(await axe(page), 'school request').toEqual([]);
      await go('/admin/cereri');
      await expect(page.getByTestId('not-staff')).toBeVisible();
      expect(await axe(page), 'back office, not staff').toEqual([]);
      await page.evaluate(() => { history.pushState({}, '', '/cont/clase'); dispatchEvent(new PopStateEvent('popstate')); });
      await page.getByRole('button', { name: /^(Creează clasa|Create the class)$/ }).click();   // with its error
      await expect(page.getByText(/^(Completează acest câmp\.|Fill in this field\.)$/)).toBeVisible();
      await page.getByLabel(/^(Numele clasei|Class name)$/).fill('Grupa mare');
      await page.getByRole('button', { name: /^(Creează clasa|Create the class)$/ }).click();
      await expect(page.getByTestId('class-row')).toHaveCount(1);
      await page.getByRole('button', { name: /^(Joacă aici|Play here)$/ }).click();
      await expect(page.getByTestId('class-on-device')).toBeVisible();
      expect(await axe(page), 'classes').toEqual([]);
      await page.getByRole('button', { name: /^(Șterge progresul clasei|Erase progress of the class)/ }).click();
      await expect(page.getByRole('alertdialog')).toBeVisible();
      expect(await axe(page), 'reset dialog').toEqual([]);
      await page.getByRole('button', { name: /^(Anulează|Cancel)$/ }).click();
      await page.getByRole('link', { name: /^(Înapoi la jocuri|Back to the games)$/ }).click();   // `seed` runs again on a reload
      await expect(page.getByTestId('sync-status')).toBeVisible();
      expect(await axe(page), 'library with the sync badge').toEqual([]);
    });

    test(`axe: schools, children, devices and pairing (${locale}, ${theme})`, async ({ page, browser, request }) => {
      test.setTimeout(90_000);
      const me = identity();
      await verifiedAdult(request, { ...me, locale });
      await fromNetwork(page, me.forwarded);
      await seed(page, theme, locale);
      await signIn(page, me.email);
      await expect(page.getByTestId('account-hello')).toBeVisible();
      const go = (path: string) => page.evaluate((p) => { history.pushState({}, '', p); dispatchEvent(new PopStateEvent('popstate')); }, path);

      await go('/cont/copii');
      await page.getByRole('button', { name: /^(Creează profilul|Create the profile)$/ }).click();   // with its error
      await expect(page.getByTestId('child-editor').getByText(/^(Completează acest câmp\.|Fill in this field\.)$/)).toBeVisible();
      expect(await axe(page), 'children').toEqual([]);
      await page.getByLabel(/^(Poreclă|Nickname)$/).fill('Albinuța');
      await page.getByRole('button', { name: /^(Creează profilul|Create the profile)$/ }).click();
      await expect(page.getByTestId('child-row')).toHaveCount(1);
      expect(await axe(page), 'children with a profile').toEqual([]);

      await go('/cont/asociaza?cod=K7M2QX');
      await expect(page.getByRole('radio')).toHaveCount(1);
      expect(await axe(page), 'pair').toEqual([]);
      await go('/cont/dispozitive');
      await expect(page.getByRole('heading', { level: 2 })).toBeVisible();
      expect(await axe(page), 'devices').toEqual([]);

      await go('/scoala');
      await page.getByLabel(/^(Numele școlii|School name)$/).fill('Școala nr. 1');
      await page.getByRole('button', { name: /^(Creează școala|Create the school)$/ }).click();
      await expect(page.getByTestId('school-licence')).toBeVisible();
      expect(await axe(page), 'school').toEqual([]);
      await page.getByRole('button', { name: /^(Invită un coleg|Invite a colleague)$/ }).click();
      await expect(page.getByRole('dialog')).toBeVisible();
      expect(await axe(page), 'invite dialog').toEqual([]);

      // The board: no account; the code and its QR code.
      const ctx = await browser.newContext();
      const board = await ctx.newPage();
      await fromNetwork(board, me.forwarded);
      await seed(board, theme, locale);
      await board.goto('/conecteaza');
      await passGate(board);
      await board.getByRole('button', { name: /^(Afișează codul|Show the code)$/ }).click();
      await expect(board.getByTestId('pairing-qr')).toBeVisible();
      expect(await axe(board), 'connect').toEqual([]);
      await ctx.close();
    });
  }
}
