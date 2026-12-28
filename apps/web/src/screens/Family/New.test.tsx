import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { emptyData } from '@/platform/gamification';
import { useSettings } from '@/platform/settings/settingsStore';
import * as family from '@/platform/storage/family';
import { keyOf } from '@/platform/storage/who';
import { renderWithI18n } from '@/test/i18n';
import { Who } from './Who';

/** The last place on „Cine se joacă?”, and the step behind it: a face, a key, and a new child plays. */
const loads: string[] = [];
beforeEach(() => { loads.length = 0; Object.assign(family.page, { load: (p: string) => { loads.push(p); }, can: async () => true }); });
afterEach(() => act(() => useSettings.setState({ classroomMode: false })));
const at = async (path = '/cine/') => {
  const router = createMemoryRouter([{ path: '/cine', Component: Who }, { path: '/cine/nou', Component: Who }, { path: '*', element: <h1>jocuri</h1> }], { initialEntries: [path] });
  await renderWithI18n(<RouterProvider router={router} />);
  return router;
};
const plus = () => screen.queryByRole('link', { name: 'Copil nou' });
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const kids = () => family.family().kids.map((k) => k.face);
const played = (id: string) => localStorage.setItem(keyOf('poiana.gamification.v1', id), JSON.stringify({ state: { data: { ...emptyData(), stats: { ...emptyData().stats, runs: 3 } } }, version: 2 }));
const add = (face: 'mimi' | 'oac' | 'nori' | 'sori' | 'ilinca') => { const kid = family.addKid(face) as { id: string }; played(kid.id); return kid.id; };

describe('a new child, chosen by the family itself', () => {
  it('with one child too: a face that is free, one key, and they are the one who plays', async () => {
    played('');
    await at();
    fireEvent.click(plus()!);
    await screen.findByRole('heading', { name: 'Copil nou' });
    expect(screen.queryByRole('textbox')).toBeNull();
    expect([...document.querySelectorAll('[data-face]')].map((f) => f.getAttribute('data-face'))).toEqual(['martinel', 'ilinca', 'oac', 'mimi', 'nori', 'sori']);
    press('Mimi');
    press('Oac');                                      // (changed one’s mind)
    expect(document.querySelectorAll('[aria-pressed="true"]')).toHaveLength(1);
    expect(kids()).toEqual(['tup']);
    press('Hai la joacă!'); press('Hai la joacă!');
    await waitFor(() => expect(loads).toEqual(['jocuri/']));
    press('Hai la joacă!');
    await act(() => new Promise((r) => setTimeout(r, 450)));
    expect([kids(), family.family().now, loads]).toEqual([['tup', 'oac'], family.family().kids[1]!.id, ['jocuri/']]);
  });

  it('neither the plus nor the key without a face adds anybody; going back leaves everything as it was', async () => {
    const router = await at();
    const before = JSON.stringify({ ...localStorage });
    fireEvent.click(plus()!);
    await screen.findByRole('heading', { name: 'Copil nou' });
    press('Hai la joacă!');
    expect(screen.getByRole('status')).toHaveTextContent('Alege întâi un prieten.');
    press('Sori');
    expect(screen.getByRole('status')).toHaveTextContent('');
    press('Înapoi');
    await screen.findByRole('heading', { name: 'Cine se joacă?' });
    expect([JSON.stringify({ ...localStorage }), loads, router.state.location.pathname]).toEqual([before, [], '/cine/']);
  });

  it('where nobody has played as one who was added, the step leads there; one more only when asked for', async () => {
    played('');
    add('nori');
    const kid = family.addKid('mimi') as { id: string };
    await at('/cine/nou/');
    expect(screen.getByText('Cu Mimi nu s-a jucat încă nimeni. Vrei să începi tu?')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Mimi' }).getAttribute('aria-pressed')).toBe('true');
    press('Hai la joacă!');
    await waitFor(() => expect(loads).toEqual(['jocuri/']));
    expect([kids(), family.family().now]).toEqual([['tup', 'nori', 'mimi'], kid.id]);
    document.body.innerHTML = '';
    await at('/cine/nou/');
    press('Alt copil nou');
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Copil nou' }));
    expect(screen.queryByRole('button', { name: 'Mimi' })).toBeNull();
    press('Oac'); press('Hai la joacă!');
    await waitFor(() => expect(loads).toHaveLength(2));
    expect(kids()).toEqual(['tup', 'nori', 'mimi', 'oac']);
  });

  it('six are all there is room for: the plus goes away, by its address too', async () => {
    for (const f of ['mimi', 'oac', 'nori', 'sori'] as const) add(f);
    await at();
    expect(plus()).toBeTruthy();
    document.body.innerHTML = '';
    add('ilinca');
    await at('/cine/nou/');
    expect([!!screen.getByRole('heading', { name: 'Cine se joacă?' }), plus()]).toEqual([true, null]);
  });

  it('the last place taken in another tab meanwhile: it says so', async () => {
    for (const f of ['mimi', 'oac', 'nori', 'sori'] as const) add(f);
    played('');
    await at('/cine/nou/');
    press('Ilinca');
    add('ilinca');
    press('Hai la joacă!');
    await screen.findByText('Aici încap șase copii.');
    expect([kids().length, loads]).toEqual([6, []]);
  });

  it('without the internet it says so, nobody is added, and the key is ready again', async () => {
    family.page.can = async () => false;
    await at('/cine/nou/');
    press('Mimi'); press('Hai la joacă!');
    await screen.findByText(/Acum nu e internet/);
    expect([kids(), screen.getByRole('button', { name: 'Hai la joacă!' }).getAttribute('aria-disabled')]).toEqual([['tup'], null]);
  });

  it('nothing of it in class mode, nor on a list of a newer version', async () => {
    act(() => useSettings.setState({ classroomMode: true }));
    await at('/cine/nou/');
    expect([!!screen.getByRole('heading', { name: 'Cine se joacă?' }), plus()]).toEqual([true, null]);
    act(() => useSettings.setState({ classroomMode: false }));
    document.body.innerHTML = '';
    localStorage.setItem('poiana.who.v1', JSON.stringify({ v: 9, now: '', kids: [{ id: '', face: 'tup' }, { id: 'abc234', face: 'oac' }] }));
    await at('/cine/nou/');
    expect([!!screen.getByRole('button', { name: 'Oac' }), plus()]).toEqual([true, null]);
  });
});
