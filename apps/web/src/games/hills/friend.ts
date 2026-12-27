import { chances } from '../kit/help';
import type { FilmOf } from '../kit/friend/film';
import type { Friend } from '../kit/friend/types';
import { keepPose, type Pose } from '../kit/run';
import { botDrive } from './engine/bot';
import { STEP_MS, applyBoosts, createGame, setPedal, tick } from './engine/game';
import type { GameState } from './engine/types';
import { readPalette } from './render/palette';
import { HillsRenderer } from './render/renderer';

const pose = (p: Pose, s: GameState) => keepPose(p, s.x, s.y, s.a);

/** Dealurile: the friend presses the gas and lets it go, over the child's own hills. */
const film: FilmOf<GameState> = {
  stepMs: () => STEP_MS,
  player: () => (s) => {
    const to = botDrive(s);
    setPedal(s, to);
    return { press: to < 0 ? 'left' : to > 0 ? 'right' : null, events: tick(s) };
  },
  harm: (s) => s.hurt - s.spare,
  live: (s) => s.status === 'playing',
  won: (s) => s.status === 'won',
  again: (lost) => { const s = createGame(lost.cfg); applyBoosts(s, chances(3)); return s; },
  place: (s) => s.far,
  ways: ['left', 'right'],
  touch: 'hold',
  picture: (canvas, el, still) => {
    const r = new HillsRenderer(canvas, readPalette(el));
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
