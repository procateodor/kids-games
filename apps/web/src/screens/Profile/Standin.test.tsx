import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, expect, it } from 'vitest';
import { MyFace } from '@/avatar/MyFace';
import { myFriend } from '@/avatar/friend';
import { fitLook } from '@/avatar/dress';
import { cleanAvatar, emptyAvatar, useAvatar } from '@/avatar/store';
import { openCloset } from '@/avatar/useCloset';
import * as family from '@/platform/storage/family';
import { renderWithI18n } from '@/test/i18n';
import { ProfilePage } from './ProfilePage';

beforeEach(async () => { await openCloset(); act(() => useAvatar.setState(emptyAvatar)); });
const page = () => renderWithI18n(<MemoryRouter initialEntries={['/jocuri/profil/']}><ProfilePage /></MemoryRouter>);
/** A drawing without the numbers React gives its parts. */
const drawn = (el: Element) => el.innerHTML.replace(/_r_\w+_/g, '');
const title = () => document.getElementById('me-title')!.textContent;

it('one child alone has the face they will have on „Cine se joacă?”: nothing of it changes when a second child is added', async () => {
  const shown = async () => {
    const view = await page();
    const face = await renderWithI18n(<MyFace size={30} />);
    const now = [title(), document.querySelector('[data-standin]')!.getAttribute('data-standin'), document.querySelector('[data-card] p')!.textContent, drawn(face.container)];
    view.unmount(); face.unmount();
    return now;
  };
  expect(localStorage.getItem('poiana.who.v1')).toBeNull();
  const alone = await shown();
  expect(alone.slice(0, 3)).toEqual(['Profilul meu: Țup', 'tup', 'Țup']);
  family.addKid('mimi');
  expect(family.family().kids[0]!.face).toBe('tup');
  expect(await shown()).toEqual(alone);
});

it('one child who was left alone keeps the friend they had, and a list nobody can read harms nothing', async () => {
  family.changeFace('', 'oac');
  expect(myFriend()).toBe('oac');
  for (const kept of ['{', '7', '{"kids":7}', '{"kids":[null,{"id":"","face":"wolf"}]}']) { localStorage.setItem('poiana.who.v1', kept); expect(myFriend(), kept).toBe(family.family().kids[0]!.face); }
});

it('a child who turns only the name has made the fox that is shown with it; so has one who did before', async () => {
  await page();
  fireEvent.click(screen.getByRole('button', { name: 'Fă-ți personajul' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Schimbă numele' }));
  act(() => useAvatar.getState().rename({ noun: 'fox', word: 'brave' }));
  expect(title()).toBe('Profilul meu: Vulpița Curajoasă');
  // the very look the stage showed before, piece by piece
  const { WARDROBE } = await openCloset();
  expect(fitLook(useAvatar.getState().look, WARDROBE)).toEqual(fitLook(null, WARDROBE));
  expect(cleanAvatar({ name: { noun: 'fox', word: 'brave' } }).look).toEqual(useAvatar.getState().look);
});

it('the friend a grown-up chose stands on the page, on the card and in the tabs until the child makes a character', async () => {
  family.addKid('mimi');
  family.changeFace('', 'oac');
  await page();
  expect(title()).toBe('Profilul meu: Oac');
  expect(document.querySelector('[data-standin="oac"]')).toBeTruthy();
  expect(document.querySelector('[data-stage]')).toBeNull();
  expect(document.querySelector('[data-card]')!.textContent).toMatch(/Oac/);
  expect(document.body.textContent).not.toMatch(/Vulpița/);
  const { container } = await renderWithI18n(<MyFace size={30} />);
  expect(container.querySelector('[data-slot="character"]')).toBeTruthy();
  // looking changes nothing; one key leads to the wardrobe, and the focus goes along
  expect(useAvatar.getState().look).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Fă-ți personajul' }));
  await waitFor(() => expect(document.querySelector('[data-stage]')).toBeTruthy());
  expect(document.getElementById('me-title')).toHaveFocus();
  fireEvent.click(await screen.findByRole('radio', { name: 'Elefant' }));
  await waitFor(() => expect(document.querySelector('[data-card]')!.textContent).not.toMatch(/Oac/));
  expect(useAvatar.getState().look?.pieces.kind).toBe('elephant');
});
