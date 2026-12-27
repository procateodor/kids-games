import type { FilmOf } from '../kit/friend/film';
import type { Friend } from '../kit/friend/types';
import { botMove } from './engine/bot';
import { STEP_MS, tick } from './engine/game';
import type { GameState } from './engine/types';
import { readPalette } from './render/palette';
import { MolesRenderer } from './render/renderer';

/** The friend's pace: he looks who it is before he taps, and a child can follow his hand. */
const CALM = { react: 26, every: 30 };

/** Cârtițele: the friend waits for who comes out, tickles the mole and lets the friends wave. */
const film: FilmOf<GameState> = {
  stepMs: () => STEP_MS,
  player: () => (s) => {
    botMove(s, CALM);
    const tapped = s.taps.length > 0 || s.letGo;
    return { press: tapped ? 'up' : null, events: tick(s) };
  },
  harm: (s) => s.oops - s.carrots - s.spare,
  live: (s) => s.status === 'playing',
  won: (s) => s.status === 'won',
  late: (s) => s.cause === 'time',
  // (any burrow, by its own key: what is shown is the hand on the garden)
  ways: [],
  touch: 'board',
  picture: (canvas, el, still) => {
    const r = new MolesRenderer(canvas, readPalette(el));
    r.reducedMotion = still;
    let at = -1;
    let ball = false;
    let run: GameState | null = null;
    return {
      resize: (w, h, dpr) => r.resize(w, h, dpr),
      heard: (ev, s, now) => {
        for (const e of ev as { type: string; hole?: number; wave?: boolean }[]) if (e.type === 'roll') ball = true; else if (!e.wave && e.hole !== undefined && (e.type === 'tickle' || e.type === 'pot' || e.type === 'gift' || e.type === 'yawn')) { at = e.hole; ball = false; }
        r.onEvents(ev as never, s, now);
      },
      draw: (s, alpha, now) => {
        if (s !== run) { run = s; at = -1; ball = false; r.reset(s); }
        r.draw(s, alpha, now);
      },
      hand: (_s, press) => (ball ? { ...r.barrowAt, down: press } : at < 0 ? null : { x: r.holeX(at), y: r.holeY(at) - 10, down: press }),
    };
  },
};

export const FRIEND: Friend<GameState> = { film };
