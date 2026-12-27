import { wayOf, type FilmOf } from '../kit/friend/film';
import type { Friend } from '../kit/friend/types';
import { botMove } from './engine/bot';
import { PADDLE, STEP_MS, tick } from './engine/game';
import type { GameState } from './engine/types';
import { readPalette } from './render/palette';
import { BricksRenderer } from './render/renderer';

/** Zidul: the friend is under the ball that got away. */
const film: FilmOf<GameState> = {
  stepMs: () => STEP_MS,
  player: () => (s) => {
    const x = s.paddle.x;
    botMove(s, false);
    const events = tick(s);
    return { press: wayOf(s.paddle.x - x, 0, 0.03), events };
  },
  harm: (s) => -s.lives - s.spare,
  live: (s) => s.status === 'playing',
  won: (s) => s.status === 'won',
  ways: ['left', 'right'],
  touch: 'board',
  picture: (canvas, el, still) => {
    const r = new BricksRenderer(canvas, readPalette(el));
    r.reducedMotion = still;
    return {
      resize: (w, h, dpr) => r.resize(w, h, dpr),
      heard: (ev, _s, now) => r.onEvents(ev as never, now),
      draw: (s, alpha, now) => r.draw(s, alpha, now),
      hand: (s, press) => ({ x: r['x0'] + s.paddle.x * r.unitX, y: r['y0'] + PADDLE.y * r.unit + 8, down: press }),
    };
  },
};

export const FRIEND: Friend<GameState> = { film };
