import { z } from 'zod';
import type { EngineLogic, Step } from '@/engine-kit/types';

/** The fixture engine of the kit's tests and workbench (doc 05 §5): tap to count, then check (a run). */
export interface Config { target: number }
export interface State { count: number; won: boolean }
export type Action = { type: 'tap' } | { type: 'check' };
export type Event = { type: 'fx/tapped'; count: number } | { type: 'fx/checked'; ok: boolean };

const configSchema = z.object({ target: z.number().int().min(1).max(9), theme: z.string().optional() }).strict();

const logic: EngineLogic<Config, State, Action, Event> = {
  id: 'tap-count',
  configSchema: configSchema as z.ZodType<Config>,
  lint: (c) => (c.target < 1 ? ['target must be at least 1'] : []),
  init: () => ({ count: 0, won: false }),
  reduce(state, action, config): Step<State, Event> {
    if (state.won) return { state, events: [] };
    if (action.type === 'tap') {
      if (state.count >= 9) return { state, events: [{ type: 'feedback/notice', reason: 'full' }] };
      const next = { count: state.count + 1, won: false };
      return { state: next, events: [{ type: 'fx/tapped', count: next.count, show: next }], counts: { moves: 1 } };
    }
    if (state.count === config.target) {
      const next = { ...state, won: true };
      return { state: next, events: [{ type: 'fx/checked', ok: true, show: next }], counts: { runs: 1 } };
    }
    const reset = { count: 0, won: false };
    return {
      state: reset,
      events: [{ type: 'fx/checked', ok: false }, { type: 'feedback/retry', reason: 'wrong-count', show: reset }],
      counts: { runs: 1 },
    };
  },
  evaluate: (s) => ({ solved: s.won }),
  solve: (c) => ({
    solvable: true, facts: { taps: c.target },
    script: [...Array.from({ length: c.target }, () => ({ type: 'tap' as const })), { type: 'check' as const }],
  }),
  describe: (s, c, locale) => (locale === 'ro' ? `Ai apăsat de ${s.count} ori din ${c.target}.` : `You pressed ${s.count} of ${c.target} times.`),
  audio: () => ({ sfx: ['tap'], voice: [] }),
  anchorPattern: /^(tap|check|mascot)$/,
};
export default logic;
