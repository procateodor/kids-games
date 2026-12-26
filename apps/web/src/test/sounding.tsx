import type { ComponentType } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { GameSound } from '@/games/kit/sound';

/*
 * What a game sounds when something happens in it (D-265): the real game on its first level, whose engine tells what the
 * test says and nothing else. The test's file puts `told` over its engine:
 *
 *     vi.mock('../engine/game', async (real) => (await import('@/test/sounding')).told(await real()));
 */

interface Told { type: string; [more: string]: unknown }
type State = Record<string, unknown>;
const next: { events: readonly Told[] | null; state: State } = { events: null, state: {} };

/** The engine, whose steps bring nothing but what the test told. */
export const told = <M extends object>(engine: M): M => ({
  ...engine,
  tick(s: State) {
    const events = next.events;
    if (!events) return [];
    next.events = null;
    Object.assign(s, next.state);
    return events;
  },
});

/** Every cue of a game's sound, by name, with what it was given: written down in place of being played. */
export function cuesOf(Sound: new (level: () => number) => GameSound): string[] {
  const heard: string[] = [];
  const names = new Set([Sound.prototype, GameSound.prototype].flatMap((p) => Object.getOwnPropertyNames(p)));
  for (const quiet of ['constructor', 'tone', 'tap', 'big', 'powers', 'needs']) names.delete(quiet);
  for (const name of names) vi.spyOn(Sound.prototype as unknown as Record<string, () => void>, name).mockImplementation((...given: unknown[]) => { heard.push(given.length ? `${name}(${given.join(', ')})` : name); });
  return heard;
}

/** Plays the game up to its first step; what is returned tells it events (and what the state then is) and gives the cues they called. */
export function sounding(Sound: new (level: () => number) => GameSound, Game: ComponentType<never>, levelId = 'u1-1') {
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
  vi.useFakeTimers();
  next.events = null;
  const heard = cuesOf(Sound);
  const G = Game as ComponentType<Record<string, unknown>>;
  render(<G mode="adventure" levelId={levelId} locale="ro" onExit={() => {}} onFinish={() => {}} hearts={4} />);
  fireEvent.click(screen.getByRole('button', { name: 'Start' }));
  // (3, 2, 1, go: each asks for the next)
  for (let i = 0; i < 9; i++) act(() => { vi.advanceTimersByTime(400); });
  return (events: Told | readonly Told[], state: State = {}, ms = 300) => {
    heard.length = 0;
    next.events = Array.isArray(events) ? events as readonly Told[] : [events as Told];
    next.state = state;
    act(() => { vi.advanceTimersByTime(ms); });
    return heard.join(' ');
  };
}
