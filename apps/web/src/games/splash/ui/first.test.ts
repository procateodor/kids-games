import { FirstKeys } from '../../kit/firstKeys';
import { configFromLevel } from '../engine/config';
import { createGame } from '../engine/game';
import { LEVELS } from '../engine/levels';
import { BASE_LOADOUT } from '../engine/save';
import type { SplashRenderer } from '../render/renderer';
import { firstHint, wayNow } from './first';

const run = (wide = false) => createGame(configFromLevel(LEVELS[0]!, BASE_LOADOUT, 1, wide, 0));
const board = { X: (x: number) => x * 40, Y: (y: number) => y * 40, boxW: 390, boxH: 844, heroPx: 44, reducedMotion: false, surface: { ctx: {} } } as unknown as SplashRenderer;

afterEach(() => { vi.restoreAllMocks(); });

describe('the first key of the first trail', () => {
  test('points to a Mudling the water does not reach, then to the open gate', () => {
    const s = run();
    s.muds.length = 1;
    Object.assign(s.muds[0]!, { x: s.hero.x, y: s.hero.y - 20 });
    expect(wayNow(s)).toBe('up');
    s.muds.length = 0; s.clear = true;
    expect(wayNow(s)).toBe('up');
    const w = run(true);
    w.muds.length = 0; w.clear = true;
    expect(wayNow(w)).toBe('right');
    // while a skill is chosen nothing is asked of the thumb
    w.choice = ['back'];
    expect(wayNow(w)).toBeNull();
  });

  test('goes for good once the child has walked that way', () => {
    const draw = vi.spyOn(FirstKeys.prototype, 'draw').mockImplementation(() => {});
    const did = vi.spyOn(FirstKeys.prototype, 'did').mockImplementation(function (this: FirstKeys) { this.on = false; });
    const s = run();
    s.muds.length = 0; s.clear = true;
    const hint = firstHint(true);
    hint.draw(board, s, 0);
    expect(draw.mock.lastCall?.[1]).toBe('up');
    s.hero.y -= 1.4;
    hint.draw(board, s, 16);
    expect(did).toHaveBeenCalledWith('up');
    const n = draw.mock.calls.length;
    hint.draw(board, s, 32);
    expect(draw.mock.calls.length).toBe(n);
    hint.stop();
  });
});
