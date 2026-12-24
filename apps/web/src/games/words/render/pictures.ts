import type { Locale } from '../../kit/types';
import { brush, type G, type Pics } from './brush';

/**
 * The clues: one flat drawing a word, in two or three tones each, the same by day and by night (they lie on paper). They
 * come in files of their own, those of the first four units and those of the others, what both languages use apart from
 * what one does. A word whose picture is not there yet shows its card empty; the game goes on.
 */
const FILES: Record<'both' | Locale, readonly (() => Promise<{ PICS: Pics }>)[]> = {
  both: [() => import('./pics/both1'), () => import('./pics/both2')],
  ro: [() => import('./pics/ro1'), () => import('./pics/ro2')],
  en: [() => import('./pics/en1'), () => import('./pics/en2')],
};
const had: Pics = {};
const asked = new Map<() => Promise<{ PICS: Pics }>, Promise<void>>();
/** Fetches what a unit's boards may show (a later unit's boards show the first ones' things too, and now and then the other language's). */
export async function fetchPictures(locale: Locale, unit: number): Promise<void> {
  const files = [FILES.both, FILES[locale], ...(unit > 4 ? [FILES[locale === 'ro' ? 'en' : 'ro'].slice(0, 1)] : [])].flatMap((f) => f.slice(0, unit > 4 ? 2 : 1));
  await Promise.all(files.map((f) => {
    let p = asked.get(f);
    if (!p) { p = f().then(({ PICS }) => { Object.assign(had, PICS); }).catch(() => { asked.delete(f); }); asked.set(f, p); }
    return p;
  }));
}

/** An English word's picture, by the name it is kept under. */
const SAME: Record<string, string> = {
  apple: 'măr', ball: 'minge', banana: 'banană', basket: 'coș', bear: 'urs', bed: 'pat', bell: 'clopot', boat: 'barcă', butterfly: 'fluture', cake: 'tort', carrot: 'morcov', castle: 'castel', cat: 'pisică', clock: 'ceas', cow: 'vacă', duck: 'rață', ear: 'ureche',
  elephant: 'elefant', fish: 'pește', fox: 'vulpe', goat: 'capră', hat: 'căciulă', hen: 'găină', horse: 'cal', house: 'casă', key: 'cheie', ladder: 'scară', lion: 'leu', map: 'hartă', mitten: 'mănușă', moon: 'lună', mushroom: 'ciupercă', nail: 'cui', nest: 'cuib',
  nose: 'nas', nut: 'nucă', pear: 'pară', pen: 'stilou', pencil: 'creion', pig: 'porc', plane: 'avion', rabbit: 'iepure', rocket: 'rachetă', sock: 'șosetă', star: 'stea', sun: 'soare', table: 'masă', tent: 'cort', tower: 'turn', train: 'tren', tree: 'copac', wheel: 'roată',
  wolf: 'lup', ant: 'furnică', balloon: 'balon',
};
export const hasPicture = (word: string): boolean => (SAME[word] ?? word) in had;
/** The picture of a word (or a family's sign) about (x, y), `size` pixels across. */
export function drawPicture(g: G, word: string, x: number, y: number, size: number): void {
  const draw = had[SAME[word] ?? word];
  if (!draw) return;
  g.save(); g.translate(x, y); g.scale(size / 104, size / 104);
  draw(brush(g));
  g.restore();
}
