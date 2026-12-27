import { chances } from '../kit/help';
import type { FilmOf } from '../kit/friend/film';
import type { Friend } from '../kit/friend/types';
import { botDirection } from './engine/bot';
import { applyBoosts, createGame, queueTurn, tick } from './engine/game';
import type { GameState } from './engine/types';
import { readPalette } from './render/palette';
import { SnakeRenderer } from './render/renderer';

const WAYS = ['up', 'right', 'down', 'left'] as const;

/** Șarpele: the friend steers the child's own snake out of the place where it was lost. */
const film: FilmOf<GameState> = {
  stepMs: (s) => s.stepMs,
  player: () => (s) => {
    const was = s.dir;
    const to = botDirection(s);
    s.queue.length = 0;
    if (to !== was) queueTurn(s, to);
    return { press: to === was ? null : WAYS[to], events: tick(s) };
  },
  harm: (s) => s.hurt - s.spare,
  live: (s) => s.status === 'playing',
  won: (s) => s.status === 'won',
  again: (lost) => { const s = createGame(lost.cfg); applyBoosts(s, chances(3)); return s; },
  place: (s) => s.gemsTaken * 1000 + s.foodEaten,
  ways: ['left', 'up', 'down', 'right'],
  touch: 'swipe',
  picture: (canvas, el, still) => {
    const r = new SnakeRenderer(canvas, readPalette(el));
    r.reducedMotion = still;
    let was: readonly number[] = [];
    return {
      resize: (w, h, dpr) => r.resize(w, h, dpr),
      before: (s) => { was = [...s.snake]; },
      heard: (ev, s, now) => r.onEvents(ev as never, s, now),
      draw: (s, alpha, now) => r.draw(s, was.length ? was : s.snake, alpha, now),
    };
  },
};

export const FRIEND: Friend<GameState> = { film };
