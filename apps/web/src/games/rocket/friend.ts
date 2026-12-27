import { chances } from '../kit/help';
import type { FilmOf } from '../kit/friend/film';
import type { Friend } from '../kit/friend/types';
import { keepPose, type Pose } from '../kit/run';
import { botFly } from './engine/bot';
import { STEP_MS, applyBoosts, createGame, setThrust, tick } from './engine/game';
import type { GameState } from './engine/types';
import { readPalette } from './render/palette';
import { RocketRenderer } from './render/renderer';

const pose = (p: Pose, s: GameState) => keepPose(p, s.x, s.y, s.tilt);

/** Racheta: the friend holds one side or both, over the child's own valley. */
const film: FilmOf<GameState> = {
  stepMs: () => STEP_MS,
  player: () => (s) => {
    const f = botFly(s);
    setThrust(s, f.left, f.right);
    return { press: f.left && f.right ? 'both' : f.left ? 'left' : f.right ? 'right' : null, events: tick(s) };
  },
  harm: (s) => s.hurt - s.spare,
  live: (s) => s.status === 'playing',
  won: (s) => s.status === 'won',
  again: (lost) => { const s = createGame(lost.cfg); applyBoosts(s, chances(3)); return s; },
  place: (s) => s.far,
  ways: ['left', 'right'],
  touch: 'hold',
  picture: (canvas, el, still) => {
    const r = new RocketRenderer(canvas, readPalette(el));
    r.reducedMotion = still;
    const was: Pose = { x: 0, y: 0, a: 0 };
    let cfg: unknown = null;
    return {
      resize: (w, h, dpr) => r.resize(w, h, dpr),
      before: (s) => pose(was, s),
      heard: (ev, s, now) => r.onEvents(ev as never, s, now),
      draw: (s, alpha, now) => {
        if (s.cfg !== cfg) { cfg = s.cfg; r.setConfig(s.cfg); pose(was, s); }
        r.draw(s, alpha, now, was);
      },
    };
  },
};

export const FRIEND: Friend<GameState> = { film };
