import { act } from '@testing-library/react';
import { useGamificationStore } from '@/platform/gamification';
import { FirstKeys } from '../../kit/firstKeys';
import { configFromLevel } from '../engine/config';
import { createGame } from '../engine/game';
import { LEVELS } from '../engine/levels';
import { EMPTY_SAVE, loadoutOf } from '../engine/save';
import type { Enemy, GameState } from '../engine/types';
import type { GuardiansRenderer } from '../render/renderer';
import { firstHint, wayNow } from './first';

const run = () => createGame(configFromLevel(LEVELS[0]!, loadoutOf(EMPTY_SAVE), 1));
const cloud = (s: GameState, i: number, dx: number, st: Enemy['st'] = 'form') => { Object.assign(s.enemies[i]!, { on: true, st, kind: 'pouter', r: 0.5, x: s.rocket.x + dx, y: 4 }); };
const stage = (turned = false) => ({ X: () => 200, Y: () => 500, unit: 40, turned, reducedMotion: false, surface: { ctx: {}, w: 390, h: 844 } }) as unknown as GuardiansRenderer;

/** The app's own record: so many levels finished with these stars. */
const have = (gameId: string, levels: Record<string, 1 | 2 | 3>) => act(() => {
  const s = useGamificationStore.getState();
  const won = Object.fromEntries(Object.entries(levels).map(([id, stars]) => [id, { stars, bestScore: 10, completed: true, plays: 1 }]));
  useGamificationStore.setState({ data: { ...s.data, games: { ...s.data.games, [gameId]: { levels: won, endlessBest: {} } } } });
});

afterEach(() => { vi.restoreAllMocks(); act(() => { useGamificationStore.getState().reset(); }); });

describe('the first key of the first stage', () => {
  test('points to the side where the nearest cloud in its place is, while none is over the rocket', () => {
    const s = run();
    expect(wayNow(s)).toBeNull();
    cloud(s, 0, -3); cloud(s, 1, 4);
    expect(wayNow(s)).toBe('left');
    cloud(s, 2, 2, 'in');
    expect(wayNow(s)).toBe('left');
    cloud(s, 3, 0.3);
    expect(wayNow(s)).toBeNull();
  });

  test('goes for good once the child has flown that way, and on a field on its side the ways are the screen’s', () => {
    const draw = vi.spyOn(FirstKeys.prototype, 'draw').mockImplementation(() => {});
    const s = run();
    cloud(s, 0, -1.2);
    const hint = firstHint(true);
    hint.draw(stage(), s, 0);
    expect(draw.mock.lastCall?.[1]).toBe('left');
    hint.draw(stage(true), s, 16);
    expect(draw.mock.lastCall?.[1]).toBe('up');
    // under the cloud after a short way, and then past it: that was the lesson
    s.rocket.x -= 0.4;
    hint.draw(stage(), s, 32);
    expect(draw.mock.lastCall?.[1]).toBeNull();
    const n = draw.mock.calls.length;
    s.rocket.x -= 2;
    hint.draw(stage(), s, 48);
    // nor in the next try
    const again = run();
    cloud(again, 0, 3);
    hint.draw(stage(), again, 64);
    expect(draw.mock.calls.length).toBe(n);
    hint.stop();
  });

  test('is not there once the stage has been won', () => {
    const draw = vi.spyOn(FirstKeys.prototype, 'draw').mockImplementation(() => {});
    have('paznicii', { 'u1-1': 1 });
    const s = run();
    cloud(s, 0, 3);
    const hint = firstHint(true);
    hint.draw(stage(), s, 0);
    expect(draw).not.toHaveBeenCalled();
    hint.stop();
  });
});
