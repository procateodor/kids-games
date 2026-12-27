import { rand, randInt, type HasRng } from '../../kit/rng';
import type { GiftKind, Kind, MoleKind, Plan, Spawn } from './types';

/**
 * A round's pop-ups, dealt from its seed before the first step: what comes and when (in steps), so a level is the same
 * on every try and what it is worth is known before it is played. Where each thing rises is chosen as it comes, from
 * the burrows free at that moment (game.ts), except for a row that pops left to right.
 */

/** The steps between two moles of a row popping one after another. */
export const SWEEP_STEPS = 16;
/** The first pop-up comes a second into the round. */
const FIRST_AT = 60;
/** So many moles laughing one after another make the first ball of laughter. */
export const LAUGH_CHAIN = 3;

/** What a tickled mole is worth, before the combo (the sleepy one in two parts: a nudge, then the tickle; `back`: the parade's last one, in a garden that has all its carrots). */
export const POINTS = { mole: 10, helmet: 20, quick: 20, gold: 50, sleepy: 30, nudge: 10, carrot: 20, back: 50 } as const;

const ORDER: ReadonlyArray<MoleKind | 'friend'> = ['mole', 'helmet', 'quick', 'gold', 'sleepy', 'friend'];

/** One kind by the mix's weights (never a friend when `noFriend`: two things popping together are not both friends). */
export function pickKind(r: HasRng, mix: Plan['mix'], noFriend = false): MoleKind | 'friend' {
  let total = 0;
  for (const k of ORDER) if (!(noFriend && k === 'friend')) total += mix[k] ?? 0;
  let roll = rand(r) * total;
  for (const k of ORDER) {
    if (noFriend && k === 'friend') continue;
    roll -= mix[k] ?? 0;
    if (roll < 0) return k;
  }
  return 'mole';
}

export function buildScript(r: HasRng, plan: Plan, cols: number, rows: number): Spawn[] {
  const out: Spawn[] = [];
  // the last pop-up comes while there is still time to tickle it
  const end = Math.round((plan.sec - plan.tell - plan.stay[1] * 1.6 - 0.4) * 60);
  let t = FIRST_AT;
  let n = 0;
  let sweep = 0;
  while (t < end) {
    const p = t / end;
    const gap = (plan.gap[0] + (plan.gap[1] - plan.gap[0]) * p) * 60;
    if (sweep < plan.rows && t >= (end * (sweep + 1)) / (plan.rows + 1)) {
      // a whole row, one burrow after another from the left
      const row = randInt(r, rows);
      for (let c = 0; c < cols; c++) out.push({ at: Math.round(t) + c * SWEEP_STEPS, kind: 'mole', hole: row * cols + c });
      sweep++;
      t += cols * SWEEP_STEPS + gap * 1.5;
      continue;
    }
    let group = 1;
    if (plan.atOnce > 1 && n >= plan.first.length && rand(r) < 0.5) group = plan.atOnce > 2 && rand(r) < 0.45 ? 3 : 2;
    for (let g = 0; g < group; g++) {
      const kind: Kind = n < plan.first.length ? plan.first[n]! : pickKind(r, plan.mix, g > 0);
      out.push({ at: Math.round(t) + g * 5, kind, hole: -1 });
      n++;
    }
    t += gap * (0.85 + rand(r) * 0.3) * (1 + (group - 1) * 0.6);
  }
  plan.gifts.forEach((kind: GiftKind, i) => {
    out.push({ at: Math.round(((end * (i + 1)) / (plan.gifts.length + 1)) * (0.9 + rand(r) * 0.2)), kind, hole: -1 });
  });
  return out.sort((a, b) => a.at - b.at);
}

const isMole = (k: Kind): k is MoleKind => k === 'mole' || k === 'helmet' || k === 'quick' || k === 'gold' || k === 'sleepy';

/** What a script's moles are worth with no combo at all, and how many of them there are (golden ones apart). */
export function scriptWorth(script: readonly Spawn[]): { worth: number; moles: number; golds: number } {
  let worth = 0;
  let moles = 0;
  let golds = 0;
  for (const sp of script) {
    if (!isMole(sp.kind)) continue;
    worth += POINTS[sp.kind];
    moles++;
    if (sp.kind === 'gold') golds++;
  }
  return { worth, moles, golds };
}
