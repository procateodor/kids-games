import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { deviceAccounts } from '@/platform/account/device';
import { loadAccounts } from '@/platform/account/load';
import { useGate } from '@/platform/session/gate';
import { useSettings } from '@/platform/settings/settingsStore';
import { dayKey, emptyData, useGamificationStore } from '@/platform/gamification';
import { keyOf } from '@/platform/storage/who';
import { storageStatus } from '@/platform/storage/safeStorage';
import * as family from '@/platform/storage/family';
import { useToasts } from '@/ui/toastStore';
import { renderWithI18n } from '@/test/i18n';
import { madeUp, quickLocks } from '@/test/secrets';
import { Corner } from './Corner';
import { playedBy } from './Played';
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
  const router = createMemoryRouter([{ path: '/cine', Component: Who }, { path: '/cine/nou', Component: Who }, { path: '/cont/*', Component: Corner }, { path: '*', element: <h1>jocuri</h1> }], { initialEntries: [path] });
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
    for (const words of [/Contul rămâne doar pe acest dispozitiv/, /Nu îți trebuie un cont ca să adaugi sau să ștergi copii/, /Nu e un lacăt/, /Dacă ștergi datele browserului/]) expect(screen.getByText(words)).toBeTruthy();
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

  it('without an account too: a child is added, another face chosen, and taken off after the question, nobody else’s things touched', async () => {
    localStorage.setItem('poiana.gamification.v1', JSON.stringify({ state: { data: { ...emptyData(), stats: { ...emptyData().stats, runs: 3 } } }, version: 2 }));
    await at('/cont');
    expect([deviceAccounts.state(), screen.queryByRole('button', { name: /^Șterge copilul/ })]).toEqual(['none', null]);   // (one alone always stays)
    press('Adaugă un copil');
    fireEvent.click(document.querySelector('[data-face="mimi"]')!);
    await screen.findByText('Mimi se poate juca de acum aici.');
    const { id } = family.family().kids[1]!;
    expect(localStorage.getItem(keyOf('poiana.settings.v1', id))).not.toBeNull();
    press('Șterge copilul: Mimi');
    const ask = within(await screen.findByRole('alertdialog', { name: 'Ștergi copilul „Mimi” de aici?' }));
    expect(family.family().kids).toHaveLength(2);
    fireEvent.click(ask.getByRole('button', { name: 'Șterge copilul' }));
    await screen.findByText('Copilul „Mimi” a fost șters de aici.');
    expect([family.family().kids.map((k) => k.id), Object.keys(localStorage).filter((k) => k.endsWith(id)), loads]).toEqual([[''], [], []]);
    expect(localStorage.getItem('poiana.gamification.v1')).toMatch(/"runs":3/);
  });

  it('an account made later takes the children along, and leaving it or deleting it loses nobody', async () => {
    family.addKid('oac'); family.addKid('nori');
    const all = () => family.family().kids.map((k) => k.face);
    await make();
    expect(all()).toEqual(['tup', 'oac', 'nori']);
    await deviceAccounts.signOut();
    expect(all()).toEqual(['tup', 'oac', 'nori']);
    // (signed out, taking a child off waits for the password; without the account it does not)
    await at('/cont');
    await heading('Intră în cont');
    expect(screen.queryByRole('button', { name: /^Șterge copilul/ })).toBeNull();
    document.body.innerHTML = '';
    deviceAccounts.remove();
    await at('/cont');
    expect(screen.getByRole('button', { name: 'Șterge copilul: Nori' })).toBeTruthy();
  });

  it('in class mode nobody is added here either', async () => {
    act(() => useSettings.getState().set('classroomMode', true));
    await at('/cont');
    expect(screen.queryByRole('button', { name: 'Adaugă un copil' })).toBeNull();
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
    expect(ask.getByText(/Copiii și tot ce au strâns rămân/)).toBeTruthy();
    fireEvent.click(ask.getByRole('checkbox', { name: 'Șterge și copiii, cu personajele și tot ce au strâns' }));
    // the words and the key say what is ticked
    expect(ask.queryByText(/rămân/)).toBeNull();
    expect(ask.getByText(/Copiii, personajele lor și tot ce au strâns dispar/)).toBeTruthy();
    fireEvent.click(ask.getByRole('button', { name: 'Șterge contul și copiii' }));
    await waitFor(() => expect(loads).toHaveLength(1));
    expect([deviceAccounts.state(), family.family().kids.length, loads]).toEqual(['none', 1, ['jocuri/']]);
  });

  it('deleting the account and the children stops before anything goes, or says exactly what went', async () => {
    const all = async () => {
      press('Șterge contul');
      const ask = within(await screen.findByRole('alertdialog'));
      fireEvent.click(ask.getByRole('checkbox'));
      fireEvent.click(ask.getByRole('button', { name: 'Șterge contul și copiii' }));
    };
    await make(); family.addKid('oac');
    await at('/cont');
    family.page.can = async () => false;               // (no internet, and the app is not saved: the next page could not come)
    await all();
    await waitFor(() => expect(said().join()).toMatch(/Acum nu e internet.*Nu s-a schimbat nimic/));
    expect([deviceAccounts.state(), family.family().kids.length]).toEqual(['locked', 2]);
    family.page.can = async () => true;
    const gone = vi.spyOn(deviceAccounts, 'remove').mockReturnValueOnce(false);
    await all();
    await waitFor(() => expect(said().join()).toMatch(/nu mai are loc\. Nu s-a schimbat nimic/));
    expect([gone.mock.calls.length, family.family().kids.length, loads]).toEqual([1, 2, []]);
    const real = Storage.prototype.setItem;            // the list of the children cannot be written, the account can go
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, k: string, v: string) { if (k === 'poiana.who.v1') throw new DOMException('full', 'QuotaExceededError'); real.call(this, k, v); });
    await all();
    await waitFor(() => expect(said().join()).toMatch(/Contul a fost șters, dar copiii au rămas/));
    expect([deviceAccounts.state(), family.family().kids.length, loads]).toEqual(['none', 2, []]);
  });

  it('taking off the child of this page needs a next page that can come', async () => {
    await make(); family.addKid('oac');
    family.page.can = async () => false;
    await at('/cont');
    press('Șterge copilul: Țup');
    fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Șterge copilul' }));
    await screen.findByText(/Acum nu e internet/);
    expect([family.family().kids.length, loads]).toEqual([2, []]);
  });

  it('who has an account is not offered another one; the address typed stays out of the browser’s history', async () => {
    await make();
    const router = await at('/cont/creare');
    await waitFor(() => expect(router.state.location.pathname).toBe('/cont'));
    await deviceAccounts.signOut();
    document.body.innerHTML = '';
    const out = await at('/cont');
    fireEvent.input(screen.getByLabelText(NAME), { target: { value: 'ana@example.test' } });
    fireEvent.click(screen.getByRole('link', { name: 'Am uitat parola' }));
    await heading('Ai uitat parola?');
    expect(out.state.location.state).toBeNull();
  });

  it('the password of now proved too long ago: the first step again, and why', async () => {
    await make();
    await at('/cont/parola-noua');
    type(NAME, 'ana'); type('Parola de acum', password); press('Continuă');
    await heading('Alege o parolă nouă');
    vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 6 * 60_000);
    type('Parola nouă', madeUp()); press('Salvează parola');
    await heading('Schimbă parola');
    expect(screen.getByRole('alert')).toHaveTextContent('Au trecut câteva minute. Scrie încă o dată parola de acum.');
  });

  it('taking a child off asks first, and names whose things go', async () => {
    await make(); family.addKid('oac');
    await at('/cont');
    press('Șterge copilul: Oac');
    const ask = within(await screen.findByRole('alertdialog', { name: 'Ștergi copilul „Oac” de aici?' }));
    fireEvent.click(ask.getByRole('button', { name: 'Păstrează' }));
    expect(family.family().kids).toHaveLength(2);
    press('Șterge copilul: Oac');
    fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Șterge copilul' }));
    await screen.findByText('Copilul „Oac” a fost șters de aici.');
    expect([family.family().kids.length, loads]).toEqual([1, []]);
  });

  it('a child who goes by a name of their own is known to the adult by the friend chosen for them; the two ways to delete say which is which', async () => {
    const kid = (family.addKid('oac') as { id: string }).id;
    localStorage.setItem(keyOf('poiana.avatar.v1', kid), JSON.stringify({ state: { look: { pieces: { kind: 'elephant' } }, name: { noun: 'elephant', word: 'merry' } }, version: 1 }));
    await make();
    await at('/cont');
    const row = within(document.querySelector<HTMLElement>('[data-kid="oac"]')!);
    expect(row.getByText('Prietenul ales: Oac')).toBeTruthy();
    expect(document.querySelector('[data-kid="tup"]')!.textContent).not.toMatch(/Prietenul/);
    fireEvent.click(row.getByRole('button', { name: /^Șterge copilul: Elefan/ }));
    expect(within(await screen.findByRole('alertdialog')).getByText(/„Șterge doar progresul unui copil”/)).toBeTruthy();
    press('Păstrează');
    fireEvent.click(screen.getByRole('link', { name: 'Șterge doar progresul unui copil' }));
    await heading('Șterge progresul');
    expect(screen.getByText('Prietenul ales: Oac')).toBeTruthy();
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

describe('the gate closes behind an adult who has gone', () => {
  const hidden = (on: boolean) => { Object.defineProperty(document, 'hidden', { configurable: true, value: on }); act(() => { document.dispatchEvent(new Event('visibilitychange')); }); };
  afterEach(() => { Reflect.deleteProperty(document, 'hidden'); vi.useRealTimers(); });

  it('when the page is hidden, but not in the middle of a form (a password is looked up in another app)', async () => {
    deviceAccounts.trial();
    await at('/cont');
    hidden(true);
    expect(useGate.getState().passed).toBe(false);
    hidden(false);
    act(() => useGate.setState({ passed: true }));
    document.body.innerHTML = '';
    await at('/cont/creare');
    type(NAME, 'ana');
    hidden(true); hidden(false);
    expect(useGate.getState().passed).toBe(true);
  });

  it('after five minutes with nobody at it; every touch and every key begins them again', async () => {
    await at('/cont');
    document.body.innerHTML = '';
    vi.useFakeTimers();
    await at('/cont');
    for (const e of [new Event('pointerdown'), new KeyboardEvent('keydown', { key: 'a' })]) {
      act(() => { vi.advanceTimersByTime(4 * 60_000); window.dispatchEvent(e); });
      expect(useGate.getState().passed).toBe(true);
    }
    act(() => { vi.advanceTimersByTime(5 * 60_000 + 15_000); });
    expect(useGate.getState().passed).toBe(false);
  });
});

describe('„Șterge progresul”, behind the gate', () => {
  const runs = (id = '') => (JSON.parse(localStorage.getItem(keyOf('poiana.gamification.v1', id)) ?? 'null') as { state: { data: { stats: { runs: number } } } } | null)?.state.data.stats.runs ?? 0;
  const played = (id: string) => localStorage.setItem(keyOf('poiana.gamification.v1', id), JSON.stringify({ state: { data: { ...emptyData(), stats: { ...emptyData().stats, runs: 3 } } }, version: 2 }));
  const LOOK = { pieces: { kind: 'fox', eyes: 'dots', mouth: 'smile', scene: 'meadow' }, tints: {}, stance: 'idle' };
  const dressed = (id: string) => localStorage.setItem(keyOf('poiana.avatar.v1', id), JSON.stringify({ state: { look: LOOK, name: { noun: 'fox', word: 'brave' }, past: [], future: [], won: [] }, version: 1 }));

  it('is behind the gate, needs no account, and names the child it is about, by the name of their character', async () => {
    const { id } = family.addKid('mimi') as { id: string };
    played(id); dressed(id);
    await at('/cont/progres', { gate: true });
    expect(screen.getByTestId('adult-gate')).toBeTruthy();
    expect(screen.queryByText('Șterge progresul')).toBeNull();
    act(() => useGate.setState({ passed: true }));
    press('Șterge progresul: Vulpița Curajoasă');
    const ask = await screen.findByRole('alertdialog', { name: 'Ștergi ce a strâns Vulpița Curajoasă?' });
    expect(ask).toHaveTextContent('Personajul și hainele lui rămân. Ceilalți copii nu pierd nimic.');
    fireEvent.click(within(ask).getByRole('button', { name: 'Șterge progresul' }));
    await screen.findByText('S-a șters ce a strâns Vulpița Curajoasă.');
    // what it says is what it did
    expect([runs(id), localStorage.getItem(`poiana.avatar.v1@${id}`)?.includes('fox'), family.family().kids[1]!.id === id, loads]).toEqual([0, true, true, []]);
  });

  it('and everything of a child, the character too, when that is what is ticked', async () => {
    const { id } = family.addKid('mimi') as { id: string };
    played(id); dressed(id); played('');
    await at('/cont/progres');
    press('Șterge progresul: Vulpița Curajoasă');
    const ask = within(await screen.findByRole('alertdialog'));
    fireEvent.click(ask.getByRole('checkbox', { name: 'Șterge și personajul, și tot ce mai are aici' }));
    expect(ask.queryByText(/hainele lui rămân/)).toBeNull();
    expect(ask.getByText(/Se pierd și personajul cu hainele lui/)).toBeTruthy();
    fireEvent.click(ask.getByRole('button', { name: 'Șterge tot' }));
    await screen.findByRole('button', { name: 'Șterge progresul: Mimi' });
    expect(Object.keys(localStorage).filter((k) => k.endsWith(id))).toEqual([]);
    expect([runs(''), family.family().kids.map((k) => k.face)]).toEqual([3, ['tup', 'mimi']]);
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
    document.body.innerHTML = '';
    await at('/cine/nou');
    expect(document.body.textContent).not.toMatch(WORDS);
  });
});

describe('what was played, for the adult', () => {
  const won = (n: number) => ({ levels: Object.fromEntries(Array.from({ length: n }, (_, i) => [`u1-${i + 1}`, { stars: 2 as const, bestScore: 1, completed: true, plays: 1 }])), endlessBest: {} });
  afterEach(() => localStorage.clear());

  it('says of each child the days, the games, the levels and the areas, and that nothing is sent; not a word of one who has not played, nor of a week without play', async () => {
    const day = dayKey(Date.now());
    localStorage.setItem('poiana.who.v1', JSON.stringify({ v: 1, now: '', gone: [], kids: [{ id: '', face: 'tup' }, { id: 'abc234', face: 'oac' }, { id: 'abc235', face: 'mimi' }] }));
    const store = (key: string, state: object, version: number) => localStorage.setItem(keyOf(key, 'abc234'), JSON.stringify({ state, version }));
    store('poiana.gamification.v1', { data: { ...emptyData(), games: { catesunt: won(3), sarpele: won(2) }, xp: { total: 90, byDay: { [day]: 90 } } } }, 2);
    store('poiana.hub.v1', { played: { catesunt: 9, sarpele: 5 } }, 1);
    await at('/cont');
    await heading('Ce s-a jucat');
    const card = document.querySelector<HTMLElement>('[data-played]')!;
    expect(within(card).getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual(['Oac']);
    expect([...card.querySelectorAll('dl > div')].map((d) => [...d.children].map((c) => c.textContent))).toEqual([
      ['Zile de joacă, din ultimele 7', '1'], ['Jocuri încercate', '2 din 27'], ['Niveluri terminate', '5'], ['Cele mai recente', 'Câte sunt?, Șarpele'], ['Domenii', expect.stringContaining('Matematică')],
    ]);
    expect(card).toHaveTextContent('Nu se trimite nimic.');
    expect(playedBy('abc234', Date.now() + 9 * 86_400_000, 'en')!.map(([what]) => what)).not.toContain('Days of play, of the last 7');
  });

  it('names, plainly and once, a level tried for a while, until it is won (D-274)', () => {
    const level = (more: object) => ({ stars: 0 as const, bestScore: 0, completed: false, plays: 4, ...more });
    const says = (l: object) => {
      useGamificationStore.setState({ data: { ...emptyData(), games: { dealuri: { levels: { ...won(1).levels, 'u2-6': level(l) }, endlessBest: {} } } } });
      return playedBy('', Date.now(), 'ro')!.find(([what]) => what === 'Exersează acum')?.[1];
    };
    expect(says({ tries: 3 })).toBeUndefined();
    expect(says({ tries: 4 })).toBe('Dealuri, unitatea 2, nivelul 6: încercați-l o dată împreună');
    expect(says({ tries: 9, skipped: true })).toBeDefined();
    expect(says({ tries: 9, completed: true })).toBeUndefined();
  });

  it('stands in the corner of an adult with an account too', async () => {
    useGamificationStore.setState({ data: { ...emptyData(), games: { catesunt: won(3) } } });
    await make();
    await at('/cont');
    await heading('Cine se joacă aici');
    expect(document.querySelector('[data-played]')).toHaveTextContent('Jocuri încercate1 din 27');
    useGamificationStore.getState().reset();
  });
});
