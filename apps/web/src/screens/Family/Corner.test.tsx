import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { deviceAccounts } from '@/platform/account/device';
import { loadAccounts } from '@/platform/account/load';
import { useGate } from '@/platform/session/gate';
import { useSettings } from '@/platform/settings/settingsStore';
import { storageStatus } from '@/platform/storage/safeStorage';
import * as family from '@/platform/storage/family';
import { useToasts } from '@/ui/toastStore';
import { renderWithI18n } from '@/test/i18n';
import { madeUp, quickLocks } from '@/test/secrets';
import { Corner } from './Corner';
import { Who } from './Who';

/** The whole way through the static site's pages, with the real back end of the device behind them. */
let password = '';
const loads: string[] = [];
beforeEach(async () => {
  password = madeUp(); quickLocks(); loads.length = 0;
  Object.assign(family.page, { load: (p: string) => { loads.push(p); }, can: async () => true });
  await loadAccounts();
});
afterEach(() => { deviceAccounts.remove(); storageStatus.closed = false; useGate.getState().close(); vi.restoreAllMocks(); useToasts.setState({ queue: [] }); });
const at = async (path: string, { gate = false, locale = 'ro' as const } = {}) => {
  const router = createMemoryRouter([{ path: '/cine', Component: Who }, { path: '/cont/*', Component: Corner }, { path: '*', element: <h1>jocuri</h1> }], { initialEntries: [path] });
  if (!gate) act(() => useGate.setState({ passed: true }));
  await renderWithI18n(<RouterProvider router={router} />, locale);
  return router;
};
const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const heading = (name: string) => screen.findByRole('heading', { name });
const NAME = 'Un nume sau adresa de e-mail';
const make = () => deviceAccounts.signUp({ address: 'ana', password, locale: 'ro' });
const said = () => useToasts.getState().queue.map((t) => t.text);

describe('the way in on the device', () => {
  it('starts behind the gate, and closes it when the adult leaves', async () => {
    const router = await at('/cont', { gate: true });
    expect(screen.getByTestId('adult-gate')).toBeTruthy();
    act(() => useGate.setState({ passed: true }));
    await heading('Colțul adulților');
    await act(() => router.navigate('/jocuri'));
    expect(useGate.getState().passed).toBe(false);
  });

  it('says in plain words what the account does and does not protect, before there is one', async () => {
    await at('/cont');
    for (const words of [/Rămâne doar pe acest dispozitiv/, /Nu e un lacăt/, /Dacă ștergi datele browserului/]) expect(screen.getByText(words)).toBeTruthy();
    fireEvent.click(screen.getByRole('link', { name: 'Fă-ți un cont' }));
    await heading('Fă-ți un cont');
    expect(screen.getByText(/nu e un lacăt pentru date/)).toBeTruthy();
    expect(screen.getByText(/nu o folosești în altă parte/)).toBeTruthy();
  });

  it('from nothing to a second child: a name, a password, a face', async () => {
    await at('/cont/creare');
    expect(screen.getByLabelText<HTMLInputElement>('Parola').autocomplete).toBe('new-password');
    type(NAME, 'Ana'); type('Parola', 'a'.repeat(12));
    press('Creează contul');
    expect((await screen.findByTestId('error-banner')).textContent).toMatch(/se ghicește ușor/);
    type('Parola', password);
    press('Creează contul');
    await heading('Cine se joacă aici');
    expect(document.querySelectorAll('[data-kid]')).toHaveLength(1);
    press('Adaugă un copil');
    fireEvent.click(document.querySelector('[data-face="mimi"]')!);
    await screen.findByText('Mimi se poate juca de acum aici.');
    expect([...document.querySelectorAll('[data-kid]')].map((k) => k.getAttribute('data-kid'))).toEqual(['tup', 'mimi']);
    expect(family.family().kids).toHaveLength(2);
  });

  it('a wrong password is said kindly, never which part of it; after five there is a wait', async () => {
    await make(); await deviceAccounts.signOut();
    await at('/cont');
    await heading('Intră în cont');
    type(NAME, 'altcineva');
    for (let i = 0; i < 5; i++) { type('Parola', madeUp()); press('Intră în cont'); await waitFor(() => expect(screen.getByRole('button', { name: 'Intră în cont' }).hasAttribute('disabled')).toBe(false)); }
    expect((await screen.findByTestId('error-banner')).textContent).toBe('Numele sau parola nu se potrivesc. Poți încerca din nou peste 30 de secunde.');
    type(NAME, 'ana'); type('Parola', password); press('Intră în cont');
    await waitFor(() => expect(screen.getByTestId('error-banner').textContent).toBe('Prea multe încercări. Poți încerca din nou peste 30 de secunde.'));
  });

  it('a lost password: the page is honest, and a new account takes the old one’s place', async () => {
    await make(); await deviceAccounts.signOut();
    family.addKid('oac');
    await at('/cont');
    fireEvent.click(screen.getByRole('link', { name: 'Am uitat parola' }));
    await screen.findByText(/nu avem de unde să îți trimitem parola/);
    press('Fă un cont nou');
    await heading('Un cont nou');
    type(NAME, 'dan'); type('Parola', madeUp());
    press('Creează contul');
    await heading('Cine se joacă aici');
    expect(document.querySelectorAll('[data-kid]')).toHaveLength(2);
  });

  it('another password: the one of now first, and the password manager is told whose the new one is', async () => {
    await make();
    await at('/cont');
    fireEvent.click(screen.getByRole('link', { name: 'Schimbă parola' }));
    await heading('Schimbă parola');
    type(NAME, 'ana'); type('Parola de acum', password); press('Continuă');
    await heading('Alege o parolă nouă');
    expect(document.querySelector<HTMLInputElement>('input[name="username"][autocomplete="username"]')?.value).toBe('ana');
    const next = madeUp();
    type('Parola nouă', next); press('Salvează parola');
    await heading('Cine se joacă aici');
    await deviceAccounts.signOut();
    expect(await deviceAccounts.signIn({ address: 'ana', password: next })).toEqual({ step: 'in' });
  });

  it('the trial account opens with one key; one’s own takes its place', async () => {
    await at('/cont');
    press('Deschide contul de probă');
    await screen.findByText(/E deschis contul de probă/);
    expect(screen.queryByRole('link', { name: 'Schimbă parola' })).toBeNull();
    fireEvent.click(screen.getByRole('link', { name: 'Fă-ți contul tău' }));
    type(NAME, 'ana'); type('Parola', password); press('Creează contul');
    await heading('Cine se joacă aici');
    expect(deviceAccounts.open()).toEqual({ trial: false });
  });

  it('signing out goes back to the games and says that the children play on', async () => {
    await make();
    const router = await at('/cont');
    press('Ieși din cont');
    await waitFor(() => expect(router.state.location.pathname).toBe('/jocuri'));
    expect([deviceAccounts.open(), said()]).toEqual([null, ['Ai ieșit din cont. Copiii se pot juca mai departe.']]);
  });

  it('deleting the account keeps the children, unless the box is ticked', async () => {
    await make(); family.addKid('oac');
    await at('/cont');
    press('Șterge contul');
    fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Șterge contul' }));
    await heading('Colțul adulților');
    expect([deviceAccounts.state(), family.family().kids.length]).toEqual(['none', 2]);
    press('Deschide contul de probă');
    await screen.findByText(/E deschis contul de probă/);
    press('Șterge contul');
    const ask = within(await screen.findByRole('alertdialog'));
    fireEvent.click(ask.getByRole('checkbox', { name: 'Șterge și copiii, cu tot ce au strâns' }));
    fireEvent.click(ask.getByRole('button', { name: 'Șterge contul' }));
    expect([deviceAccounts.state(), family.family().kids.length, loads]).toEqual(['none', 1, ['jocuri/']]);
  });

  it('taking a child off asks first, and names whose things go', async () => {
    await make(); family.addKid('oac');
    await at('/cont');
    press('Șterge: Oac');
    const ask = within(await screen.findByRole('alertdialog', { name: 'Ștergi tot ce a strâns Oac?' }));
    fireEvent.click(ask.getByRole('button', { name: 'Păstrează' }));
    expect(family.family().kids).toHaveLength(2);
    press('Șterge: Oac');
    fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Șterge' }));
    await screen.findByText('Ce a strâns Oac a fost șters.');
    expect([family.family().kids.length, loads]).toEqual([1, []]);
  });

  it('a record it cannot read is said kindly; one of a newer version is left alone', async () => {
    localStorage.setItem('poiana.account.v1', '{');
    await at('/cont');
    expect(screen.getByText(/nu se mai poate citi/)).toBeTruthy();
    document.body.innerHTML = '';
    localStorage.setItem('poiana.account.v1', '{"v":9}');
    await at('/cont');
    expect(screen.getByText(/versiune mai nouă/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Deschide contul de probă' })).toBeNull();
  });
});

describe('„Cine se joacă?”', () => {
  it('has a face for each child and nothing to read or to fill in; the one who plays is marked', async () => {
    family.addKid('mimi');
    await at('/cine');
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.getByRole('button', { name: 'Țup, se joacă acum' }).getAttribute('aria-current')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: 'Mimi' }));
    fireEvent.click(screen.getByRole('button', { name: 'Mimi' }));
    await waitFor(() => expect(loads).toEqual(['jocuri/']));
    expect(family.family().now).toBe(family.family().kids[1]!.id);
  });
  it('the one who plays goes back to the games, with no new page', async () => {
    const router = await at('/cine');
    press(/Țup/);
    await waitFor(() => expect(router.state.location.pathname).toBe('/jocuri'));
    expect(loads).toEqual([]);
  });
  it('without the internet it says so and the faces are ready again', async () => {
    family.addKid('mimi');
    family.page.can = async () => false;
    await at('/cine');
    press('Mimi');
    await screen.findByText(/Acum nu e internet/);
    expect(screen.getByRole('button', { name: 'Mimi' }).getAttribute('aria-disabled')).toBeNull();
  });
  it('in class mode no way leads to the adults’ corner', async () => {
    act(() => useSettings.getState().set('classroomMode', true));
    await at('/cine');
    expect(screen.queryByRole('link', { name: 'Pentru adulți' })).toBeNull();
  });
});

describe('the words', () => {
  it('nothing before the gate speaks of an account', async () => {
    const WORDS = /\b(cont|contul|conturi|conturile|autentificare|e-mail|parol[aă])\b/i;
    await at('/cont', { gate: true });
    expect(document.body.textContent).not.toMatch(WORDS);
    document.body.innerHTML = '';
    await at('/cine');
    expect(document.body.textContent).not.toMatch(WORDS);
  });
});
