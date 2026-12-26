import { act, cleanup, fireEvent, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { renderWithI18n } from '@/test/i18n';
import { Landing } from './Landing';

// (its lower half and its panel are chunks of their own, still coming when these tests end)
vi.mock('./Below', () => ({ default: () => null, Footer: () => null }));
const settings = vi.hoisted(() => { let come = () => {}; const coming = new Promise<void>((r) => { come = r; }); return { coming, come: () => come() }; });
vi.mock('./Settings', async () => { await settings.coming; return { default: () => <p>Panoul</p> }; });

function Hub() {
  const go = useNavigate();
  return <><h1>Jocuri</h1><button type="button" onClick={() => go(-1)}>Înapoi</button></>;
}

describe('the way in from the landing', () => {
  it('the back key comes back to the landing from the games („Intră în poiană” took its place, so back left the site)', async () => {
    await renderWithI18n(<MemoryRouter><Routes><Route path="/" element={<Landing />} /><Route path="/jocuri/" element={<Hub />} /></Routes></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: 'Intră în poiană' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Înapoi' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Bun venit în Poiana!' })).toBeInTheDocument();
  });
});

it('the settings’ key stays down while their code comes (on a slow net the press showed nothing)', async () => {
  await renderWithI18n(<MemoryRouter><Landing /></MemoryRouter>);
  const gear = screen.getByRole('button', { name: 'Setări' });
  fireEvent.click(gear);
  expect(gear).toHaveAttribute('data-pressed', 'true');
  await act(async () => settings.come());
  expect(await screen.findByText('Panoul')).toBeInTheDocument();
});

it('a child who has played here is welcomed back, and the key says that the play goes on', async () => {
  localStorage.setItem('poiana.gamification.v1', JSON.stringify({ state: { data: { stats: { runs: 1 } } }, version: 2 }));
  await renderWithI18n(<MemoryRouter><Landing /></MemoryRouter>);
  expect(screen.getByRole('heading', { level: 1, name: 'Bine ai revenit în Poiana!' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Joacă mai departe' })).toBeInTheDocument();
  cleanup();
  // (what cannot be read is a first visit)
  localStorage.setItem('poiana.gamification.v1', '{');
  await renderWithI18n(<MemoryRouter><Landing /></MemoryRouter>);
  expect(screen.getByRole('heading', { level: 1, name: 'Bun venit în Poiana!' })).toBeInTheDocument();
  localStorage.removeItem('poiana.gamification.v1');
});
