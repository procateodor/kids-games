import type { Emitted, Step } from '@/engine-kit/types';
import type { BalanceConfig } from '../schema';
import { fits } from './capacity';
import { balanced, constraintMet, itemsById, onPan, solutionKey, sums } from './sums';
import type { BalanceAction, BalanceEvent, BalanceState, Place } from './types';

type Ev = Emitted<BalanceState, BalanceEvent>;

export function init(config: BalanceConfig): BalanceState {
  return {
    placement: Object.fromEntries(config.items.map((i) => [i.id, i.at])),
    order: { left: config.items.filter((i) => i.at === 'left').map((i) => i.id), right: config.items.filter((i) => i.at === 'right').map((i) => i.id) },
    found: [],
    lastWeigh: null,
    status: 'playing',
  };
}

function moveItem(state: BalanceState, id: string, to: Place): BalanceState {
  const from = state.placement[id]!;
  const order = { left: state.order.left.filter((x) => x !== id), right: state.order.right.filter((x) => x !== id) };
  if (to !== 'tray') order[to] = [...order[to], id];
  void from;
  return { ...state, placement: { ...state.placement, [id]: to }, order };
}

const label = (state: BalanceState, config: BalanceConfig) => {
  const free = config.items.filter((i) => !i.locked && state.placement[i.id] !== 'tray').map((i) => i.value).sort((a, b) => a - b);
  return free.join(' + ');
};

/** Runs only on a balanced state (doc 07 §4.3, `judge`). */
function judge(next: BalanceState, config: BalanceConfig, events: Ev[]): BalanceState {
  events.push({ type: 'bal/balanced', total: sums(next, config).left });
  if (!constraintMet(next, config)) {
    events.push({ type: 'feedback/retry', reason: 'wrong-count', voice: 'bal.count.exact' });
    return next;
  }
  if (config.goal.distinctSolutions === 1) {
    const won: BalanceState = { ...next, status: 'won' };
    for (const i of config.items) if (i.kind === 'mystery') events.push({ type: 'bal/reveal', itemId: i.id, value: i.value });
    return won;
  }
  const key = solutionKey(next, config);
  if (next.found.includes(key)) {
    events.push({ type: 'feedback/notice', reason: 'already-found', voice: 'bal.found.again' });
    return next;
  }
  let s: BalanceState = { ...next, found: [...next.found, key] };
  if (s.found.length === config.goal.distinctSolutions) {
    s = { ...s, status: 'won' };
    events.push({ type: 'bal/solution-found', index: s.found.length, of: config.goal.distinctSolutions, label: label(next, config), show: s });
    return s;
  }
  events.push({ type: 'bal/solution-found', index: s.found.length, of: config.goal.distinctSolutions, label: label(next, config), show: s });
  events.push({ type: 'feedback/partial', found: s.found.length, of: config.goal.distinctSolutions });
  const back = config.items.filter((i) => !i.locked && s.placement[i.id] !== 'tray').map((i) => i.id);
  for (const id of back) s = moveItem(s, id, 'tray');
  s = { ...s, lastWeigh: null };
  events.push({ type: 'bal/return-free', itemIds: back, show: s });
  return s;
}

export function reduce(state: BalanceState, action: BalanceAction, config: BalanceConfig): Step<BalanceState, BalanceEvent> {
  if (state.status !== 'playing') return { state, events: [] };
  const byId = itemsById(config);
  switch (action.type) {
    case 'poke': {
      const it = byId.get(action.itemId);
      if (!it?.locked) return { state, events: [] };
      return { state, events: [{ type: 'bal/poke', itemId: it.id }] };
    }
    case 'place': {
      const it = byId.get(action.itemId);
      if (!it || it.locked) return { state, events: [] };
      const from = state.placement[it.id]!;
      if (action.to === from) return { state, events: [] };
      if (action.to !== 'tray') {
        if (!config.rules.dropTargets.includes(action.to))
          return { state, events: [{ type: 'bal/rejected', itemId: it.id, to: action.to, reason: 'not-a-target' }] };
        if (!fits([...onPan(state, config, action.to), it]))
          return { state, events: [{ type: 'bal/rejected', itemId: it.id, to: action.to, reason: 'full' }] };
      }
      const before = sums(state, config).d;
      let next: BalanceState = { ...moveItem(state, it.id, action.to), lastWeigh: null };
      const events: Ev[] = [{ type: 'bal/move', itemId: it.id, from, to: action.to, show: next }];
      if (config.rules.weighing === 'live') {
        const s = sums(next, config);
        if (s.d !== before) events.push({ type: 'bal/tilt', from: before, to: s.d, left: s.left, right: s.right, flipped: Math.sign(before) * Math.sign(s.d) < 0 });
        if (balanced(next, config)) next = judge(next, config, events);
      }
      return { state: next, events, counts: { moves: 1 } };
    }
    case 'weigh': {
      if (config.rules.weighing !== 'on-request') return { state, events: [] };
      const onPans = config.items.some((i) => !i.locked && state.placement[i.id] !== 'tray');
      if (!onPans) return { state, events: [{ type: 'feedback/notice', reason: 'nothing-to-weigh', voice: 'bal.weigh.empty' }] };
      const s = sums(state, config);
      let next: BalanceState = { ...state, lastWeigh: { d: s.d } };
      const events: Ev[] = [{ type: 'bal/release' }, { type: 'bal/tilt', from: 0, to: s.d, left: s.left, right: s.right, flipped: false, show: next }];
      if (balanced(next, config)) {
        next = judge(next, config, events);
        if (next.status !== 'won') events.push({ type: 'bal/hold' });
      } else {
        events.push({ type: 'feedback/retry', reason: 'not-balanced', voice: s.d > 0 ? 'bal.heavier.right' : 'bal.heavier.left' });
        events.push({ type: 'bal/hold' });
      }
      return { state: next, events, counts: { runs: 1 } };
    }
  }
}

export const evaluate = (state: BalanceState, config: BalanceConfig) => ({
  solved: state.status === 'won',
  progress: state.found.length / config.goal.distinctSolutions,
});
