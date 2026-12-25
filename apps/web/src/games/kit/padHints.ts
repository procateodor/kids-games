import type { Locale } from './types';

/*
 * The start panel's line about the controls when a controller is connected: which of its keys play this game. {a}, {b}
 * and {s} stand for the keys' own signs, which are not the same on every make. A line is no longer than the one it
 * stands in for on a finger's screen, or fits on one row, so the panel does not grow on a small phone. Fetched only
 * with a controller there (screens/Play/usePadWords.ts).
 */
type Line = Readonly<Record<Locale, string>>;
export const PAD_HINTS: Readonly<Record<string, Line>> = {
  sarpele: { ro: 'Crucea sau stick-ul întoarce șarpele.', en: 'The D-pad or the stick turns the snake.' },
  autostrada: { ro: 'Crucea sau stick-ul schimbă banda. {s}: pauză.', en: 'The D-pad or stick changes lane.' },
  racheta: { ro: 'Stânga și dreapta: câte un motor, care întoarce racheta. {a}: amândouă. {s}: pauză.', en: 'Left and right: one thruster each, which turns the rocket. {a}: both. {s}: pause.' },
  dealuri: { ro: '{a} sau dreapta: gaz. {b} sau stânga: frână. În aer, gazul ridică botul și frâna îl coboară.', en: '{a} or right: gas. {b} or left: brake. In the air the gas lifts the nose and the brake drops it.' },
  bolidul: { ro: 'Stânga și dreapta: câte un motor, care întoarce mașina. {a}: amândouă, drept înainte. {s}: pauză.', en: 'Left and right: one thruster each, which turns the car. {a}: both, straight on. {s}: pause.' },
  norisor: { ro: 'Apasă {a} și Nori urcă puțin; altfel coboară singur.', en: 'Press {a} and Nori climbs a little; otherwise he sinks.' },
  perechile: { ro: 'Crucea alege o carte, {a} o întoarce.', en: 'The D-pad picks a card, {a} turns it.' },
  goana: { ro: 'Stânga și dreapta schimbă banda, sus sau {a} sare, jos sau {b} alunecă. {s}: pauză.', en: 'Left and right change lane, up or {a} jumps, down or {b} slides. {s}: pause.' },
  peticele: { ro: 'Crucea mută peticul, {a} îl plantează, {b} ia alt petic.', en: 'The D-pad moves the patch, {a} plants it, {b}: another.' },
  cosurile: { ro: 'Crucea alege coșul, {a} ridică și pune, {b} dă înapoi. {s}: pauză.', en: 'The D-pad picks a basket, {a} lifts and puts down, {b} takes a move back. {s}: pause.' },
  zidul: { ro: 'Stick-ul sau crucea mișcă paleta. {a} lansează mingea. {s}: pauză.', en: 'The stick or the D-pad moves the paddle. {a} serves the ball. {s}: pause.' },
  cartitele: { ro: 'Crucea alege vizuina, {a} gâdilă cârtița. {s}: pauză.', en: 'The D-pad picks the burrow, {a} tickles the mole. {s}: pause.' },
  culesul: { ro: 'Stick-ul sau crucea mișcă coșul. {s}: pauză.', en: 'The stick or the D-pad moves the basket. {s}: pause.' },
  livada: { ro: '{a} ridică fructul, crucea îl schimbă cu vecinul, {b} îl lasă jos. {s}: pauză.', en: '{a} picks a fruit up, the D-pad swaps it, {b} puts it down. {s}: pause.' },
  turnul: { ro: 'Apasă {a} ca să lași scândura să cadă.', en: 'Press {a} to drop the plank.' },
  bulele: { ro: 'Stânga și dreapta țintesc, {a} suflă bula, {b} o schimbă cu cea care așteaptă. {s}: pauză.', en: 'Left and right aim, {a} blows the bubble, {b} swaps it with the one that waits. {s}: pause.' },
  baia: { ro: 'Crucea mută cercul de la o pată la alta, {a} freacă (ține apăsat), {b} schimbă unealta. La masă, {a} dă bunătatea.', en: 'The D-pad moves the ring from spot to spot, {a} rubs (keep it down), {b} changes the tool. At supper, {a} gives the treat.' },
  camara: { ro: 'Crucea alege lucrul, apoi borcanul. {a} ridică și dă drumul, {b} lasă jos.', en: 'The D-pad picks the thing, then the jar. {a} lifts and lets go, {b} puts down.' },
  istetii: { ro: 'Crucea alege răspunsul, {a} îl apasă.', en: 'The D-pad picks, {a} answers.' },
  paznicii: { ro: 'Stick-ul sau crucea mișcă racheta. Razele pornesc singure. {a}: sclipirea soarelui. {s}: pauză.', en: 'The stick or the D-pad moves the rocket. The beams fire by themselves. {a}: the sun flash. {s}: pause.' },
  turnirul: { ro: 'Crucea alege mișcarea, {a} o face. {s}: pauză. Nu te grăbește nimeni.', en: 'The D-pad picks a move, {a} makes it. {s}: pause. Nobody is hurrying you.' },
  stropii: { ro: 'Stick-ul sau crucea te duce prin cameră. Când stai pe loc, stropești singur. {a} alege abilitatea. {s}: pauză.', en: 'The stick or the D-pad walks you through the room. Stand still and you spray by yourself. {a} chooses a skill. {s}: pause.' },
  eroii: { ro: 'Crucea și {a} așază echipa, {b}: cea mai bună echipă. În meci, {a} aprinde scânteia.', en: 'The D-pad and {a} place the team, {b}: best team. In the match, {a} releases a special.' },
  catesunt: { ro: 'Crucea mută cercul, {a} alege, {b} ia înapoi. {s}: pauză.', en: 'The D-pad moves the ring, {a} chooses, {b} takes back. {s}: pause.' },
  trosc: { ro: 'Stick-ul îndoaie, în jos sau în sus. Ori {a}: scurt puțin, ținut apăsat tare. {s}: pauză.', en: 'The stick bends it, down or up. Or {a}: a tap a little, holding it hard. {s}: pause.' },
  bucatele: { ro: 'Crucea mută cercul, {a} ia și pune bucățica, {b} o întoarce. {s}: pauză.', en: 'The D-pad moves the ring, {a} takes and puts a piece, {b} turns it. {s}: pause.' },
  cuvintel: { ro: 'Crucea alege litera, {a} o pune; încă o dată {a}: gata cuvântul. {b} o ia înapoi. {s}: pauză.', en: 'The D-pad picks a letter, {a} adds it; {a} again: the word is ready. {b} takes it back. {s}: pause.' },
};

/** The signs on a controller's keys, from what it calls itself: the lower key, the right one, and the one that pauses. */
export function padSigns(id: string): { a: string; b: string; s: string } {
  if (/054c|playstation|dualshock|dualsense/i.test(id)) return { a: '✕', b: '○', s: 'Options' };
  if (/057e|nintendo|joy-?con|switch/i.test(id)) return { a: 'B', b: 'A', s: '+' };
  return { a: 'A', b: 'B', s: 'Start' };
}

export function padHint(gameId: string, locale: Locale, padId: string): string | null {
  const line = PAD_HINTS[gameId]?.[locale];
  const signs = padSigns(padId);
  return line ? line.replace(/\{([abs])\}/g, (_, k: 'a' | 'b' | 's') => signs[k]) : null;
}
