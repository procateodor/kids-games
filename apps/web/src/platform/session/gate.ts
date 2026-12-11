import { create } from 'zustand';

/**
 * The adult gate's state (doc 22 §2), in memory only: nothing about it is stored. Passing it opens the adult area until
 * the person leaves it; three wrong answers close it for 30 seconds (doc 13 Phase 14 §12). A speed bump that keeps
 * small children out, not a verification of age (doc 11 B.2 rule 11).
 */
export const GATE_TRIES = 3;
export const GATE_LOCK_MS = 30_000;

export interface Question { a: number; b: number }
/** A two-digit by one-digit product (36–171): easy for an adult, out of reach for the youngest players. */
export const newQuestion = (rnd: () => number = Math.random): Question => ({ a: 12 + Math.floor(rnd() * 8), b: 3 + Math.floor(rnd() * 7) });

interface GateState {
  passed: boolean;
  question: Question;
  wrong: number;
  lockedUntil: number;
  answer(value: number, now?: number): 'pass' | 'wrong' | 'locked';
  /** Leaving the adult area closes the gate behind the adult. */
  close(): void;
  /** After the lock: a new question and three new tries. */
  unlock(): void;
}

export const useGate = create<GateState>()((set, get) => ({
  passed: false,
  question: newQuestion(),
  wrong: 0,
  lockedUntil: 0,
  answer(value, now = Date.now()) {
    const s = get();
    if (now < s.lockedUntil) return 'locked';
    if (value === s.question.a * s.question.b) { set({ passed: true, wrong: 0 }); return 'pass'; }
    const wrong = s.wrong + 1;
    if (wrong >= GATE_TRIES) { set({ wrong, lockedUntil: now + GATE_LOCK_MS }); return 'locked'; }
    set({ wrong });
    return 'wrong';
  },
  close() { set({ passed: false, question: newQuestion(), wrong: 0 }); },
  unlock() { set({ wrong: 0, lockedUntil: 0, question: newQuestion() }); },
}));
