import type { Locale } from '@/engine-kit/types';

/** The sentences of `describe`, one table per language (doc 19 §5.4). No word changes form with a number. */
export const messages: Record<Locale, {
  actor(row: number, col: number): string;
  goal(kind: 'carrot' | 'burrow', row: number, col: number): string;
  plan(used: number, slots: number, list: string): string;
  planEmpty(slots: number): string;
  stopped(n: number): string;
  carrots(missing: number): string;
  puddles: string;
  key(row: number, col: number): string;
  keyTaken: string;
  hedgehog(row: number, col: number): string;
  dir: Record<'up' | 'down' | 'left' | 'right', string>;
  times(n: number): string;
}> = {
  ro: {
    actor: (r, c) => `Țup este pe rândul ${r}, coloana ${c}.`,
    goal: (k, r, c) => `${k === 'carrot' ? 'Morcovul' : 'Vizuina'} este pe rândul ${r}, coloana ${c}.`,
    plan: (u, s, l) => `Planul are ${u} din ${s} locuri ocupate: ${l}.`,
    planEmpty: (s) => `Planul este gol. Are ${s} locuri.`,
    stopped: (n) => `Țup s-a oprit la săgeata ${n}.`,
    carrots: (m) => `Morcovi de adunat: ${m}.`,
    puddles: 'Băltoacele sunt alunecoase: Țup alunecă peste ele.',
    key: (r, c) => `Poarta este încuiată. Cheia este pe rândul ${r}, coloana ${c}.`,
    keyTaken: 'Țup are cheia. Poarta este deschisă.',
    hedgehog: (r, c) => `Un arici este pe rândul ${r}, coloana ${c}.`,
    dir: { up: 'sus', down: 'jos', left: 'stânga', right: 'dreapta' },
    times: (n) => `ori ${n}`,
  },
  en: {
    actor: (r, c) => `Țup is in row ${r}, column ${c}.`,
    goal: (k, r, c) => `The ${k === 'carrot' ? 'carrot' : 'burrow'} is in row ${r}, column ${c}.`,
    plan: (u, s, l) => `The plan uses ${u} of ${s} places: ${l}.`,
    planEmpty: (s) => `The plan is empty. It has ${s} places.`,
    stopped: (n) => `Țup stopped at arrow ${n}.`,
    carrots: (m) => `Carrots to collect: ${m}.`,
    puddles: 'The puddles are slippery: Țup slides across them.',
    key: (r, c) => `The gate is locked. The key is in row ${r}, column ${c}.`,
    keyTaken: 'Țup has the key. The gate is open.',
    hedgehog: (r, c) => `A hedgehog is in row ${r}, column ${c}.`,
    dir: { up: 'up', down: 'down', left: 'left', right: 'right' },
    times: (n) => `times ${n}`,
  },
};
