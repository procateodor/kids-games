import { wayOf, type FilmOf } from '../kit/friend/film';
import type { Friend } from '../kit/friend/types';
import { readGameSave } from '../kit/save';
import { makeBot } from './engine/bot';
import { STEP_MS, tick } from './engine/game';
import { readSave } from './engine/save';
import type { GameState } from './engine/types';
import { readPalette } from './render/palette';
import { GuardiansRenderer } from './render/renderer';

/** Păzitorii: the friend moves aside just enough for what falls to go by. */
const film: FilmOf<GameState> = {
  stepMs: () => STEP_MS,
  player: () => {
    const play = makeBot();
    return (s) => {
      play(s);
      const { x, y } = s.rocket;
      const events = tick(s);
      return { press: wayOf(s.rocket.x - x, s.rocket.y - y, 0.025), events };
    };
  },
  harm: (s) => s.bumps,
  live: (s) => s.status === 'playing',
  won: (s) => s.status === 'won',
  ways: ['left', 'up', 'down', 'right'],
  touch: 'board',
  picture: (canvas, el, still) => {
    const r = new GuardiansRenderer(canvas, readPalette(el));
    r.reducedMotion = still;
    const save = readGameSave('paznicii', readSave);
    r.setCrew(save.rocket, save.pilot, save.parts);
    let run: GameState | null = null;
    return {
      resize: (w, h, dpr) => r.resize(w, h, dpr),
      heard: (ev, _s, now) => r.onEvents(ev as never, now),
      draw: (s, alpha, now) => { if (s !== run) { run = s; r.reset(); } r.draw(s, alpha, now); },
      hand: (s, press) => ({ x: r.X(s.rocket.x, s.rocket.y), y: r.Y(s.rocket.x, s.rocket.y) + 26, down: !!press }),
    };
  },
};

export const FRIEND: Friend<GameState> = { film };
