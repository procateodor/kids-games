import { wayOf, type FilmOf } from '../kit/friend/film';
import type { Friend } from '../kit/friend/types';
import { botMove } from './engine/bot';
import { RIM_Y, STEP_MS, tick } from './engine/game';
import type { GameState } from './engine/types';
import { readPalette } from './render/palette';
import { CatchRenderer } from './render/renderer';

/** Culesul: the friend goes under what falls where the child let it go by, and out from under what is rotten. */
const film: FilmOf<GameState> = {
  stepMs: () => STEP_MS,
  player: () => (s) => {
    const x = s.basket.x;
    botMove(s);
    const events = tick(s);
    return { press: wayOf(s.basket.x - x, 0, 0.03), events };
  },
  harm: (s) => s.slips - s.spare,
  live: (s) => s.status === 'playing',
  won: (s) => s.status === 'won',
  late: (s) => s.cause === 'time',
  ways: ['left', 'right'],
  touch: 'board',
  picture: (canvas, el, still) => {
    const r = new CatchRenderer(canvas, readPalette(el));
    r.reducedMotion = still;
    return {
      resize: (w, h, dpr) => r.resize(w, h, dpr),
      heard: (ev, _s, now) => r.onEvents(ev as never, now),
      draw: (s, alpha, now) => r.draw(s, alpha, now),
      hand: (s, press) => ({ x: r['sx'](s.basket.x), y: r['sy'](RIM_Y) + 14, down: !!press }),
    };
  },
};

export const FRIEND: Friend<GameState> = { film };
