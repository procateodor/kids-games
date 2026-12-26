import { wayOf, type FilmOf } from '../kit/friend/film';
import type { Friend } from '../kit/friend/types';
import { readGameSave } from '../kit/save';
import { makeBot } from './engine/bot';
import { STEP_MS, tick } from './engine/game';
import { readSave } from './engine/save';
import type { GameState } from './engine/types';
import { readPalette } from './render/palette';
import { SplashRenderer } from './render/renderer';

/** Stropii: the friend steps off the red ring and stands where the water still reaches. */
const film: FilmOf<GameState> = {
  stepMs: () => STEP_MS,
  player: () => {
    const play = makeBot();
    return (s) => {
      play(s);
      return { press: wayOf(s.input.dx, s.input.dy, 0.2), events: tick(s) };
    };
  },
  harm: (s) => s.splats,
  live: (s) => s.status === 'playing',
  won: (s) => s.status === 'won',
  ways: ['left', 'up', 'down', 'right'],
  touch: 'swipe',
  picture: (canvas, el, still) => {
    const r = new SplashRenderer(canvas, readPalette(el));
    r.reducedMotion = still;
    const save = readGameSave('stropii', readSave);
    r.setCrew(save.hero, save.gear.hat, save.gear.sprayer, save.gear.boots, save.gear.pack, save.tiers);
    let run: GameState | null = null;
    return {
      resize: (w, h, dpr) => r.resize(w, h, dpr),
      heard: (ev, _s, now) => r.onEvents(ev as never, now),
      draw: (s, alpha, now) => { if (s !== run) { run = s; r.reset(); } r.draw(s, alpha, now); },
    };
  },
};

export const FRIEND: Friend<GameState> = { film };
