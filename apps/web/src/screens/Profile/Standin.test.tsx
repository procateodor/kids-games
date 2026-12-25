import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { beforeEach, expect, it } from 'vitest';
import { MyFace } from '@/avatar/MyFace';
import { emptyAvatar, useAvatar } from '@/avatar/store';
import { openCloset } from '@/avatar/useCloset';
import * as family from '@/platform/storage/family';
import { renderWithI18n } from '@/test/i18n';
import { ProfilePage } from './ProfilePage';

beforeEach(async () => { await openCloset(); act(() => useAvatar.setState(emptyAvatar)); });
const page = () => renderWithI18n(<MemoryRouter initialEntries={['/jocuri/profil/']}><ProfilePage /></MemoryRouter>);
const title = () => document.getElementById('me-title')!.textContent;

it('one child, for whom nobody chose anybody: the wardrobe, as always, and a smile for a face', async () => {
  await page();
  expect(title()).toMatch(/Vulpița Veselă$/);
  expect(document.querySelector('[data-standin]')).toBeNull();
  const { container } = await renderWithI18n(<MyFace size={30} />);
  expect(container.querySelector('[data-slot="character"]')).toBeNull();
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
