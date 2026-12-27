/**
 * Whether a child is stuck in a run, in plain numbers (D-274): how long the game has waited for them since they last came
 * nearer, and the tries that did not help. No clock and no screen of its own, so that tests and simulated children can
 * drive it. Nothing of it is kept, sent or shown as a judgement: it only says how much help to offer now.
 */
export type HelpStep = 0 | 1 | 2 | 3;

export interface Rules {
  /** Seconds the game has waited since the child last came nearer: until the sign, the tip, and „Arată-mi”. */
  sign: number;
  tip: number;
  show: number;
  /** The light never waits longer than this, however slowly the child thinks: one who has stopped is not left alone. */
  latest: number;
  /** The tries that did not help, for the same three; the same one again counts as two. */
  wrongs: readonly [number, number, number];
}
export const RULES: Rules = { sign: 18, tip: 30, show: 45, latest: 26, wrongs: [2, 3, 5] };

/**
 * A child who thinks is not stuck (D-275). How long this one takes before a move that is made is learnt as they play, and the help
 * waits three and a half times as long as that, where it is more than the rules say. One long look away hardly counts.
 */
const TIMES_OWN = 3.6;
const LEARNS = 0.25;
/** (the second of two presses comes sooner than the first: a short thought says less than a long one) */
const FORGETS = 0.1;
const AWAY = 2.5;

/** „Ajutor în joc”: `much`, the way it comes by itself; `little`: later, and no words until the end of the ladder. */
export type HelpAmount = 'much' | 'little';
const LATER = 2.5;
/** After one loss at the level, and after more: a child who has been here before waits less. */
const SOONER = [1, 0.75, 0.5];

export class Stuck {
  private readonly rules: Rules;
  private readonly little: boolean;
  private readonly pace: number;
  /** How long the child thinks before a move, in ms: it may be handed on to the next run. */
  own: number;
  private waited = 0;
  private wrongs = 0;
  private last = '';
  /** The wrong tries answered already (`did`): they count again only with another one. */
  private answered = 0;
  /** What was refused does not come back before the next step nearer. */
  private most: HelpStep = 3;

  constructor({ rules, amount = 'much', losses = 0, own }: { rules?: Partial<Rules>; amount?: HelpAmount; losses?: number; own?: number } = {}) {
    this.rules = { ...RULES, ...rules };
    this.little = amount === 'little';
    this.pace = 1000 * (this.little ? LATER : 1) * SOONER[Math.min(losses, SOONER.length - 1)]!;
    this.own = own ?? (this.rules.sign * this.pace) / TIMES_OWN;
  }

  /** A move was made after a thought (a moment between two presses is none, and what came after the friend's line was no thought of their own). */
  private thought(): void {
    const longer = Math.min(this.waited, this.own * AWAY) - this.own;
    if (this.waited > 600 && this.step < 2) this.own += longer * (longer > 0 ? LEARNS : FORGETS);
    this.waited = 0;
  }
  /** The child came nearer to the goal: all of it begins again. */
  near(): void { this.thought(); this.wrongs = this.answered = 0; this.last = ''; this.most = 3; }
  /** What was shown was done, or something else that is right and not nearer yet: the light goes out, the time begins again. */
  did(): void { this.thought(); this.answered = this.wrongs; }
  /** Busy with something neither right nor wrong (a new card turned, a piece turned round): the time begins again, nothing else. */
  busy(): void { this.thought(); }
  /** A try that did not help; `what` is a short key of the thing and its place. */
  wrong(what: string): void { this.wrongs += what && what === this.last ? 2 : 1; this.last = what; }
  /** The game waited for the child this long. */
  wait(ms: number): void { this.waited += ms; }
  /** Refused, or given: no more than the step before it until the child comes nearer. */
  passed(step: HelpStep): void { this.most = Math.max(0, step - 1) as HelpStep; }

  get step(): HelpStep {
    const { sign, tip, show, latest, wrongs: w } = this.rules;
    // for a slow child the light comes later; the line and the key soon after it
    const light = Math.max(sign * this.pace, Math.min(latest * 1000, this.own * TIMES_OWN));
    const line = Math.max(tip * this.pace, light + 8000);
    const key = Math.max(show * this.pace, line + 12_000);
    const tries = this.wrongs > this.answered ? this.wrongs / (this.little ? LATER : 1) : 0;
    const step = this.waited >= key || tries >= w[2] ? 3 : this.waited >= line || tries >= w[1] ? 2 : this.waited >= light || tries >= w[0] ? 1 : 0;
    const now = Math.min(step, this.most) as HelpStep;
    return this.little && now === 2 ? 1 : now;
  }
}
