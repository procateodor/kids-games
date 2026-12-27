import { act, fireEvent, render, screen } from '@testing-library/react';
import { useGamificationStore } from '@/platform/gamification';
import { EMPTY_SAVE } from '../engine/save';
import { STRINGS } from '../strings';
import { GuardiansGame } from './GuardiansGame';

/** How often the camp's window was asked for; the first time the net fails. */
const net = vi.hoisted(() => ({ asked: 0 }));
vi.mock('./HangarDialog', () => {
  if (++net.asked === 1) throw new Error('the net is away');
  return { HangarDialog: ({ open }: { open: boolean }) => (open ? <p>the camp</p> : null) };
});

beforeAll(() => { HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext; });

test('the camp’s window is asked for as soon as the start card stands; one that did not come is asked for again by the press', async () => {
  act(() => { useGamificationStore.getState().saveGame('paznicii', { ...EMPTY_SAVE }); });
  render(<GuardiansGame mode="adventure" levelId="u1-1" locale="ro" onExit={() => {}} onFinish={() => {}} />);
  expect(net.asked).toBe(0);
  await vi.waitFor(() => expect(net.asked).toBe(1), { timeout: 2000 });
  fireEvent.click(screen.getByRole('button', { name: STRINGS.ro.intro.camp }));
  expect(await screen.findByText('the camp')).toBeInTheDocument();
  expect(net.asked).toBe(2);
});
