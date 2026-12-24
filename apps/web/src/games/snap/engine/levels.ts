import type { LevelDef, ThingSpec } from './types';

/**
 * Stage 1 has one level at its place in the game (`u1-1`) and, behind it, a bench of eight: one for each rule, to try
 * and to test it on its own. The bench is not part of the game to come.
 */
const g: ThingSpec = { kind: 'grisina', rule: 'plain' };

export const LEVELS: readonly LevelDef[] = [
  {
    id: 'u1-1', unit: 1, index: 1,
    title: { ro: 'Pătura de picnic', en: 'The Picnic Blanket' },
    tip: { ro: 'Trage de un capăt până face trosc. Fiecare lucru se rupe în felul lui.', en: 'Pull one end until it snaps. Each thing breaks in its own way.' },
    things: [g, g, { kind: 'ciocolata', rule: 'order', lines: [1, 2] }, { kind: 'creanga', rule: 'brisk' }, { kind: 'turture', rule: 'gentle' }, g],
    crumbs: 8, ease: 1.4, streak: 3, slips: 2,
  },
  ...([
    ['plain', { ro: 'Îndoaie', en: 'Bend' }, [g, g, g]],
    ['brisk', { ro: 'Dintr-odată', en: 'In One Go' }, [{ kind: 'creanga', rule: 'brisk' }, { kind: 'creanga', rule: 'brisk' }, { kind: 'creanga', rule: 'brisk' }]],
    ['gentle', { ro: 'Încetișor', en: 'Gently' }, [{ kind: 'turture', rule: 'gentle' }, { kind: 'turture', rule: 'gentle' }, { kind: 'turture', rule: 'gentle' }]],
    ['hold', { ro: 'Ține așa', en: 'Hold It There' }, [{ kind: 'ciocolata', rule: 'hold' }, { kind: 'grisina', rule: 'hold' }, { kind: 'ciocolata', rule: 'hold' }]],
    ['order', { ro: 'Pe rând', en: 'One by One' }, [{ kind: 'ciocolata', rule: 'order', lines: [1, 2] }, { kind: 'ciocolata', rule: 'order', lines: [2, 3, 1] }, { kind: 'grisina', rule: 'order', lines: [2, 1] }]],
    ['beat', { ro: 'Când trece licuriciul', en: 'When the Firefly Passes' }, [{ kind: 'turture', rule: 'beat' }, { kind: 'grisina', rule: 'beat' }, { kind: 'turture', rule: 'beat' }]],
    ['fro', { ro: 'Încoace și încolo', en: 'To and Fro' }, [{ kind: 'verde', rule: 'fro' }, { kind: 'verde', rule: 'fro' }, { kind: 'verde', rule: 'fro' }]],
    ['spring', { ro: 'Până la capăt', en: 'All the Way' }, [{ kind: 'nuia', rule: 'spring' }, { kind: 'nuia', rule: 'spring' }, { kind: 'nuia', rule: 'spring' }]],
  ] as ReadonlyArray<[string, LevelDef['title'], ThingSpec[]]>).map(([rule, title, things], i): LevelDef => ({
    id: `r-${rule}`, unit: 2, index: i + 1, title, things, crumbs: 5, ease: 1, streak: 3, slips: 0,
  })),
];

export const levelById = (id: string): LevelDef | undefined => LEVELS.find((l) => l.id === id);
