import { chances } from '../kit/help';
import type { FilmOf } from '../kit/friend/film';
import type { Friend } from '../kit/friend/types';
import type { Way } from '../kit/firstKeys';
import { keepPose } from '../kit/run';
import { botActs } from './engine/bot';
import { STEP_MS, act, applyBoosts, createGame, tick } from './engine/game';
import type { Action, GameState } from './engine/types';
import { readPalette } from './render/palette';
import { RunnerRenderer } from './render/renderer';

const WAY: Readonly<Record<Action, Way>> = { left: 'left', right: 'right', jump: 'up', slide: 'down' };

/** Poteca: the friend runs the child's own path past the place where it ended. */
const film: FilmOf<GameState> = {
  stepMs: () => STEP_MS,
  player: () => {
    const asked: Action[] = [];
    return (s) => {
      asked.length = 0;
      for (const a of botActs(s, asked)) act(s, a);
      return { press: asked.length ? WAY[asked[asked.length - 1]!] : null, events: tick(s) };
    };
  },
  harm: (s) => s.stumbles - s.lives,
  live: (s) => s.status === 'playing',
  won: (s) => s.status === 'won',
  again: (lost) => { const s = createGame(lost.cfg); applyBoosts(s, chances(3)); return s; },
  place: (s) => s.dist,
  ways: ['left', 'up', 'down', 'right'],
  touch: 'swipe',
  picture: (canvas, el, still) => {
    const r = new RunnerRenderer(canvas, readPalette(el));
    r.reducedMotion = still;
    r.greeting = false;
    const was = { x: 0, y: 0, a: -1 };
    let duck = 0;
    let cfg: unknown = null;
    return {
      resize: (w, h, dpr) => r.resize(w, h, dpr),
      before: (s) => { keepPose(was, s.x, s.y, s.dist); duck = s.duck; },
      heard: (ev, s) => r.onEvents(ev as never, s),
      draw: (s, alpha, now) => {
        if (s.cfg !== cfg) { cfg = s.cfg; r.setConfig(s.cfg); }
        if (was.a < 0 || Math.abs(was.a - s.dist) > 3) { keepPose(was, s.x, s.y, s.dist); duck = s.duck; }
        r.draw(s, alpha, now, was, duck);
      },
    };
  },
};

export const FRIEND: Friend<GameState> = { film };
