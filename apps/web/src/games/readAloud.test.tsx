import { act, render, screen } from '@testing-library/react';
import { useGamificationStore } from '@/platform/gamification';
import { useSettings } from '@/platform/settings/settingsStore';
import { EMPTY_SAVE } from './arena/engine/save';
import { GAMES } from './registry';

/*
 * Every game's start card is read to a child who cannot read yet, in the same way and once, and none with the sound off
 * (kit/Overlays.tsx, `IntroFrame`). A new game is in it by being in the registry.
 */
const said = vi.hoisted(() => ({ lines: [] as string[], hushed: 0 }));
vi.mock('@/platform/audio/useSpeech', () => {
  const say = (words: string) => { if (words) said.lines.push(words); };
  const hush = () => { said.hushed++; };
  return { useSpeech: (_locale: string, wanted = true) => ({ can: wanted, say, hush }) };
});

beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
  act(() => { useGamificationStore.getState().saveGame('turnirul', { ...EMPTY_SAVE, made: true }); });
});
beforeEach(() => { said.lines = []; said.hushed = 0; });
afterEach(() => useSettings.getState().reset());

test.each(GAMES.map((g) => [g.id, g] as const))('%s: its card says the level and what to do, once, and stops as it goes', async (_, meta) => {
  const { Game, levels } = await meta.load();
  const level = levels[4]!;
  const card = (locale: 'ro' | 'en') => <Game key={locale} mode="adventure" levelId={level.id} locale={locale} onExit={() => {}} onFinish={() => {}} seed={3} />;
  act(() => { useSettings.setState({ muted: true, voiceEnabled: true }); });
  const { unmount } = render(card('ro'));
  await screen.findByRole('button', { name: 'Start' }, { timeout: 5000 });
  expect(said.lines, 'with the sound off').toEqual([]);
  // the sound turned on over the card: it is read from there
  await act(async () => { useSettings.setState({ muted: false }); });
  await vi.waitFor(() => expect(said.lines).toHaveLength(1));
  expect(said.lines[0]!.startsWith(level.title.ro), said.lines[0]).toBe(true);
  expect(said.lines[0]!.length, said.lines[0]).toBeGreaterThan(level.title.ro.length + 8);
  unmount();
  expect(said.hushed).toBeGreaterThan(0);
  expect(said.lines).toHaveLength(1);
});
