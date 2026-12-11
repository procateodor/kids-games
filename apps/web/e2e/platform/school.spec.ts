import { test, expect, type Browser, type Page } from '@playwright/test';
import { API, fromNetwork, identity, linkIn, mailTo, passGate, platformOnly, signIn, verifiedAdult } from './support';

/**
 * Doc 13 Phase 16: a school with an owner and an invited teacher; roles decide who sees colleagues' addresses and who
 * manages. Child profiles: a nickname, an avatar from the stickers and an age band, nothing else.
 */
platformOnly();

const welcomed = (page: Page) => page.addInitScript(() => {
  if (!localStorage.getItem('poiana.settings.v1')) {
    localStorage.setItem('poiana.settings.v1', JSON.stringify({ state: { welcomed: true, classroomPromptSeen: true }, version: 1 }));
  }
});
async function adult(browser: Browser, me: ReturnType<typeof identity>) {
  const ctx = await browser.newContext({ baseURL: API });
  const page = await ctx.newPage();
  await fromNetwork(page, me.forwarded);
  await welcomed(page);
  return { ctx, page };
}

test('an owner creates a school, invites a teacher who accepts; roles decide what each sees', async ({ browser, request }) => {
  test.setTimeout(120_000);
  const owner = { ...identity(), name: 'Maria Directoare' };
  const teacher = { ...identity(), name: 'Dan Învățător' };
  await verifiedAdult(request, owner);
  await verifiedAdult(request, teacher);

  const o = await adult(browser, owner);
  await signIn(o.page, owner.email);
  await expect(o.page.getByTestId('account-hello')).toBeVisible();
  await o.page.getByRole('link', { name: 'Școala mea' }).click();
  await expect(o.page.getByText('Nu faci parte din nicio școală.')).toBeVisible();
  await o.page.getByLabel('Numele școlii').fill('Școala Gimnazială Nr. 7');
  await o.page.getByRole('button', { name: 'Creează școala' }).click();
  await expect(o.page.getByRole('heading', { level: 1, name: 'Școala Gimnazială Nr. 7' })).toBeVisible();
  await expect(o.page.getByTestId('school-role')).toContainText('proprietar');
  await expect(o.page.getByTestId('school-licence')).toBeVisible();
  const schoolUrl = o.page.url();

  await o.page.getByLabel('Clasă nouă a școlii').fill('Clasa I A');
  await o.page.getByRole('button', { name: 'Creează clasa' }).click();
  await expect(o.page.getByTestId('school-class').filter({ hasText: 'Clasa I A' })).toBeVisible();

  await o.page.getByRole('button', { name: 'Invită un coleg' }).click();
  const dialog = o.page.getByRole('dialog');
  await dialog.getByLabel('Adresa de e-mail').fill(teacher.email);
  await expect(dialog.getByRole('radio', { name: /^profesor/ })).toBeChecked();
  await dialog.getByRole('button', { name: 'Trimite invitația' }).click();
  await expect(o.page.getByText(`Am trimis invitația la ${teacher.email}.`)).toBeVisible();
  await expect(o.page.getByTestId('invitation-row')).toContainText(teacher.email);

  // The teacher opens the e-mail's link, signs in, comes back to the invitation and accepts.
  const mail = await mailTo(request, teacher.email, /Invitație în școala/);
  expect(mail.Text).toContain('Școala Gimnazială Nr. 7');
  const t = await adult(browser, teacher);
  await t.page.goto(linkIn(mail));
  await expect(t.page).toHaveURL(/\/cont\/autentificare\?inapoi=/);
  // The invitation opens without the gate, but only that page: the sign-in page is gated (D-099).
  await passGate(t.page);
  await t.page.getByLabel('Adresa de e-mail').fill(teacher.email);
  await t.page.getByLabel('Parola').fill('o frază destul de lungă 42');
  await t.page.getByRole('button', { name: 'Intră în cont' }).click();
  await expect(t.page.getByText(/te invită cu rolul de profesor/)).toBeVisible();
  await t.page.getByRole('button', { name: 'Acceptă' }).click();
  await expect(t.page.getByTestId('school-role')).toContainText('profesor');

  // A teacher sees colleagues' names, not their addresses, and manages nothing.
  const members = t.page.getByTestId('member-table');
  await expect(members).toContainText(owner.name);
  await expect(members).not.toContainText(owner.email);
  await expect(t.page.getByRole('button', { name: 'Invită un coleg' })).toHaveCount(0);
  await expect(t.page.getByText('Invitații în așteptare')).toHaveCount(0);
  await t.page.goto('/cont/clase');
  await passGate(t.page);
  await expect(t.page.getByTestId('class-row').filter({ hasText: 'Clasa I A' })).toContainText('Școala Gimnazială Nr. 7');

  // The owner sees the teacher's address, makes them an administrator, then removes them.
  await o.page.goto(schoolUrl);
  await passGate(o.page);
  await expect(o.page.getByTestId('member-table')).toContainText(teacher.email);
  await o.page.getByRole('button', { name: `Fă administrator pe ${teacher.name}` }).click();
  await expect(o.page.getByTestId('member-row').filter({ hasText: teacher.name })).toContainText('administrator');
  await o.page.getByRole('button', { name: `Scoate din școală pe ${teacher.name}` }).click();
  await o.page.getByRole('alertdialog').getByRole('button', { name: 'Scoate din școală' }).click();
  await expect(o.page.getByTestId('member-row')).toHaveCount(1);

  await t.page.goto('/scoala');
  await passGate(t.page);
  await expect(t.page.getByText('Nu faci parte din nicio școală.')).toBeVisible();
  await o.ctx.close(); await t.ctx.close();
});

test('a parent creates a child profile with a nickname, a sticker and an age band, and plays as it', async ({ browser, request }) => {
  test.setTimeout(90_000);
  const me = identity();
  await verifiedAdult(request, me);
  const p = await adult(browser, me);
  await signIn(p.page, me.email);
  await expect(p.page.getByTestId('account-hello')).toBeVisible();
  await p.page.getByRole('link', { name: 'Profilurile copiilor' }).click();
  await expect(p.page.getByText('O poreclă, nu numele complet.')).toBeVisible();

  // A nickname is letters only: no digits, no address.
  await p.page.getByLabel('Poreclă').fill('ana2@x.ro');
  await p.page.getByRole('button', { name: 'Creează profilul' }).click();
  await expect(p.page.getByText('Porecla poate conține doar litere, spații, cratimă și apostrof.')).toBeVisible();
  await p.page.getByLabel('Poreclă').fill('Albinuța');
  await p.page.getByRole('radio', { name: 'Fluture' }).check();
  await p.page.getByRole('radio', { name: '7–8 ani' }).check();
  await p.page.getByRole('button', { name: 'Creează profilul' }).click();
  await expect(p.page.getByText('Profilul «Albinuța» a fost creat.')).toBeVisible();
  const row = p.page.getByTestId('child-row').filter({ hasText: 'Albinuța' });
  await expect(row).toContainText('7–8 ani');
  await expect(row.locator('[data-sticker="butterfly/violet"]')).toBeVisible();
  await expect(p.page.locator('input[type="file"]')).toHaveCount(0);

  await row.getByRole('button', { name: 'Joacă aici ca «Albinuța»' }).click();
  await expect(p.page.getByText('Acest dispozitiv joacă acum pentru «Albinuța».')).toBeVisible();
  await expect(row.getByTestId('child-on-device')).toBeVisible();

  await row.getByRole('button', { name: 'Șterge profilul «Albinuța»' }).click();
  await p.page.getByRole('alertdialog').getByRole('button', { name: 'Șterge' }).click();
  await expect(p.page.getByText('Profilul «Albinuța» a fost șters.')).toBeVisible();
  await expect(p.page.getByTestId('child-row')).toHaveCount(0);
  const settings = await p.page.evaluate(() => JSON.parse(localStorage.getItem('poiana.settings.v1') ?? '{}') as { state: { activeClassId: string } });
  expect(settings.state.activeClassId).toBe('local');
  await p.ctx.close();
});
