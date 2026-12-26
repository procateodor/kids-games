import type { FilmOf } from '../kit/friend/film';
import type { Friend } from '../kit/friend/types';
import { botMove } from './engine/bot';
import { STEP_MS, tick } from './engine/game';
import type { GameState } from './engine/types';
import { readPalette } from './render/palette';
import { StackRenderer } from './render/renderer';

/** Turnul: the friend lets the plank go over the middle, where the child's fell beside it. */
const film: FilmOf<GameState> = {
  stepMs: () => STEP_MS,
  player: () => (s) => {
    botMove(s);
    const press = s.input.drop ? 'down' : null;
    return { press, events: tick(s) };
  },
  harm: (s) => s.slips,
  live: (s) => s.status === 'playing',
  won: (s) => s.status === 'won',
  ways: ['down'],
  touch: 'tap',
  picture: (canvas, el, still) => {
    const r = new StackRenderer(canvas, readPalette(el));
    r.reducedMotion = still;
    let run: GameState | null = null;
    return {
      resize: (w, h, dpr) => r.resize(w, h, dpr),
      heard: (ev, s, now) => r.onEvents(ev as never, now, s),
      draw: (s, alpha, now) => { if (s !== run) { run = s; r.reset(); } r.draw(s, alpha, now); },
    };
  },
};

export const FRIEND: Friend<GameState> = { film };
