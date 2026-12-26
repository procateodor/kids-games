import { fireEvent, screen, waitFor } from '@testing-library/react';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { standIn } from '@/platform/account/load';
import { WAYS } from '@/platform/account/ways';
import type { Accounts } from '@/platform/account/types';
import { renderWithI18n } from '@/test/i18n';
import { pretend } from '@/test/pretend';
import { madeUp } from '@/test/secrets';
import { CheckEmail, ComeBack, SignIn, leave, returnTo } from './SignIn';
import { SignUp } from './SignUp';
import { Forgot, Renew } from './Password';

const password = madeUp();
let calls: string[] = [];
const at = async (path: string, over: Partial<Accounts> = {}) => {
  const p = pretend(password, over);
  calls = p.calls;
  standIn(p.back);
  const router = createMemoryRouter([
    { path: '/cont/autentificare', Component: SignIn }, { path: '/cont/inapoi', Component: ComeBack }, { path: '/cont/creare', Component: SignUp },
    { path: '/cont/verificare', Component: CheckEmail }, { path: '/cont/resetare', Component: Forgot }, { path: '/cont/parola-noua', Component: Renew },
    { path: '*', element: <h1>acasă</h1> },
  ], { initialEntries: [path] });
  await renderWithI18n(<RouterProvider router={router} />);
  return router;
};
const type = (label: string | RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const heading = (name: string) => screen.findByRole('heading', { name });
const banner = () => screen.findByTestId('error-banner');
const gone = { to: '' };
beforeEach(() => { gone.to = ''; vi.spyOn(leave, 'to').mockImplementation((url) => { gone.to = url; }); });

describe('sign in, with every way there is', () => {
  it('by password; a wrong one is said over the fields, emptied and ready to be typed again, the address stays', async () => {
    const router = await at('/cont/autentificare');
    type('Adresa de e-mail', 'ana@example.test');
    type('Parola', madeUp());
    press('Intră în cont');
    expect((await banner()).textContent).toBe('Adresa de e-mail sau parola nu sunt corecte.');
    const field = screen.getByLabelText<HTMLInputElement>('Parola');
    expect([field.value, document.activeElement, field.getAttribute('aria-describedby')]).toEqual(['', field, 'refusal']);
    expect(screen.getByLabelText<HTMLInputElement>('Adresa de e-mail').value).toBe('ana@example.test');
    type('Parola', password);
    press('Intră în cont');
    await waitFor(() => expect(router.state.location.pathname).toBe('/cont'));
  });

  it('says what is missing beside its field, and asks nobody', async () => {
    await at('/cont/autentificare');
    press('Intră în cont');
    const field = await waitFor(() => { const f = screen.getByLabelText('Adresa de e-mail'); expect(f.getAttribute('aria-invalid')).toBe('true'); return f; });
    expect(document.activeElement).toBe(field);
    expect(document.getElementById(field.getAttribute('aria-describedby')!)?.textContent).toBe('Completează acest câmp.');
    // put right, it is no longer red (D-276)
    fireEvent.input(field, { target: { value: 'ana' } });
    expect(field).not.toHaveAttribute('aria-invalid', 'true');
    expect(calls).toEqual([]);
  });

  it('shows and hides the password; the fields carry the names a password manager looks for', async () => {
    await at('/cont/autentificare');
    const field = screen.getByLabelText<HTMLInputElement>('Parola');
    expect([field.type, field.autocomplete, screen.getByLabelText<HTMLInputElement>('Adresa de e-mail').autocomplete]).toEqual(['password', 'current-password', 'username']);
    press('Arată ce ai scris');
    expect(field.type).toBe('text');
    press('Ascunde ce ai scris');
    expect(field.type).toBe('password');
  });

  it('shows a key for each way the back end has, and none it has not', async () => {
    await at('/cont/autentificare');
    await waitFor(() => expect(document.querySelectorAll('[data-way]')).toHaveLength(4));
    expect([...document.querySelectorAll('[data-way]')].map((b) => b.textContent)).toEqual(WAYS.slice(1).map((w) => w.name.ro));
  });
  it('none at all where there is only the password', async () => {
    const ways = vi.fn(() => Promise.resolve(['password'] as const));
    await at('/cont/autentificare', { ways });
    await waitFor(() => expect(ways).toHaveBeenCalled());
    expect(document.querySelector('[data-way]')).toBeNull();
  });

  it('by a link sent to the address typed; without one it asks for it', async () => {
    await at('/cont/autentificare');
    const key = await screen.findByRole('button', { name: 'Trimite-mi un link de conectare' });
    fireEvent.click(key);
    expect(calls).toEqual([]);
    expect(document.activeElement).toBe(screen.getByLabelText('Adresa de e-mail'));
    fireEvent.input(screen.getByLabelText('Adresa de e-mail'), { target: { value: ' ana@example.test' } });
    fireEvent.click(key);
    await heading('Verifică-ți e-mailul');
    expect(calls).toEqual(['begin link ana@example.test']);
  });

  it.each(['Google', 'Apple'])('by %s: the page goes there, and comes back signed in', async (name) => {
    await at('/cont/autentificare');
    fireEvent.click(await screen.findByRole('button', { name: `Continuă cu ${name}` }));
    await waitFor(() => expect(gone.to).toBe(`https://${name.toLowerCase()}.example.test/`));
  });
  it('back from a provider: a new account, a closed page, or an account to be joined by its password', async () => {
    const router = await at('/cont/inapoi?da');
    await waitFor(() => expect(router.state.location.pathname).toBe('/cont'));
    document.body.innerHTML = '';
    await at('/cont/inapoi?nu');
    expect((await banner()).textContent).toMatch(/Nu ai terminat conectarea/);
    document.body.innerHTML = '';
    const third = await at('/cont/inapoi?altul');
    await heading('Ai deja un cont aici');
    type('Parola', madeUp());
    press('Leagă conturile');
    await banner();
    type('Parola', password);
    press('Leagă conturile');
    await waitFor(() => expect(third.state.location.pathname).toBe('/cont'));
  });

  it('by phone: the number, then the digits of the message', async () => {
    const router = await at('/cont/autentificare');
    fireEvent.click(await screen.findByRole('button', { name: 'Continuă cu telefonul' }));
    await heading('Numărul tău de telefon');
    type('Numărul de telefon', '0000');
    press('Trimite codul');
    await heading('Scrie codul primit');
    type('Codul din mesaj', '12');
    press('Confirmă');
    await screen.findByText('Codul are șase cifre.');
    type('Codul din mesaj', '000000');
    press('Confirmă');
    expect((await banner()).textContent).toBe('Codul nu este corect.');
    type('Codul din mesaj', '123456');
    press('Confirmă');
    await waitFor(() => expect(router.state.location.pathname).toBe('/cont'));
  });

  it('goes on to the page that asked for it, and only to one of this app’s own', async () => {
    const router = await at('/cont/autentificare?inapoi=%2Fscoala%2Fa1');
    type('Adresa de e-mail', 'ana@example.test'); type('Parola', password); press('Intră în cont');
    await waitFor(() => expect(router.state.location.pathname).toBe('/scoala/a1'));
    for (const bad of [null, '//example.test', 'https://example.test', '/cont/../x', '/jocuri', '/cont\\x']) expect(returnTo(bad)).toBe('/cont');
  });
});

describe('sign up with the server', () => {
  it('asks for the name and both documents, never ticked in advance, then sends to the inbox', async () => {
    await at('/cont/creare');
    press('Creează contul');
    expect(await screen.findAllByText('Bifează pentru a continua.')).toHaveLength(2);
    expect(calls).toEqual([]);
    type('Numele afișat', 'Ana'); type('Adresa de e-mail', 'ana@example.test'); type('Parola', 'scurtă');
    fireEvent.click(screen.getByRole('checkbox', { name: 'Am citit și accept termenii de utilizare.' }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Am citit informarea privind datele personale.' }));
    press('Creează contul');
    await screen.findByText('Parola trebuie să aibă cel puțin 10 semne.');
    type('Parola', password);
    press('Creează contul');
    await heading('Verifică-ți e-mailul');
    press('Trimite din nou mesajul');
    await screen.findByText(/am trimis din nou mesajul/);
    expect(calls).toEqual(['signUp', 'resend ana@example.test']);
  });
});

describe('the password lost, with the server', () => {
  it('asks for the address and answers the same for every one', async () => {
    await at('/cont/resetare');
    type('Adresa de e-mail', 'ana@example.test');
    press('Trimite linkul');
    await screen.findByText(/Dacă există un cont cu această adresă/);
    expect(calls).toEqual(['forgot ana@example.test']);
  });
  it('the page of the message takes the new one; without its token, or with an old one, it says so', async () => {
    await at('/cont/parola-noua?token=bun');
    type('Parola nouă', password);
    press('Salvează parola');
    await screen.findByText(/Parola a fost schimbată/);
    document.body.innerHTML = '';
    await at('/cont/parola-noua');
    await screen.findByText(/Linkul nu este complet/);
    document.body.innerHTML = '';
    await at('/cont/parola-noua?error=INVALID_TOKEN');
    await screen.findByText('Linkul nu mai este valabil. Cere unul nou.');
    document.body.innerHTML = '';
    await at('/cont/parola-noua?token=vechi');
    type('Parola nouă', password);
    press('Salvează parola');
    expect((await banner()).textContent).toBe('Linkul nu mai este valabil. Cere unul nou.');
  });
});
