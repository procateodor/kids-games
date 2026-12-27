import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { expect, it, vi } from 'vitest';
import { GAMES, type GameModule } from '@/games/registry';
import { Duo } from './Duo';
import { ruleOf } from './turns';

// The parted screen comes in a part of its own. Here it comes when the test lets it.
const line = vi.hoisted(() => { let come = () => {}; const here = new Promise<void>((r) => { come = r; }); return { here, come: () => come() }; });
vi.mock('./both/Both', async () => { await line.here; return { Both: () => <p>amândoi deodată</p> }; });

const module: GameModule = { Game: () => <p>pe rând</p>, levels: [], units: [], layout: [], endless: { about: { ro: '', en: '' }, difficulties: [{ id: 'calm', name: { ro: 'Liniștit', en: 'Calm' }, about: { ro: '', en: '' } }] } };

it('a way to play pressed before the parted screen has come waits for it, and does not turn into taking turns', async () => {
  render(<MemoryRouter><Duo game={GAMES[0]!} module={module} rule={ruleOf('sarpele')!} /></MemoryRouter>);
  const stage = () => document.querySelector('[data-duo]')!.getAttribute('data-duo');
  fireEvent.click(document.querySelector('[data-when="side"]')!);
  const race = screen.getByRole('button', { name: /^Întrecere/ });
  fireEvent.click(race);
  await act(async () => { await new Promise((r) => setTimeout(r, 60)); });
  expect(stage()).toBe('setup');
  expect(race.getAttribute('aria-busy')).toBe('true');
  line.come();
  await waitFor(() => expect(screen.getByText('amândoi deodată')).toBeTruthy());
  expect(screen.queryByText('pe rând')).toBeNull();
});
