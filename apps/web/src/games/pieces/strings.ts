import { SHELL_STRINGS, enCount, roCount, type ShellStrings } from '../kit/strings';
import type { Hue, Locale, Outline, Shape, Slip } from './engine/types';

/**
 * Bits and Pieces' own words, Romanian first, English second, on top of the words every game shares
 * (kit/strings.ts, D-143): `STRINGS[locale]` holds both. The child cannot read: everything is asked by the picture,
 * and these are the friend's short lines for a grown-up to read aloud, the panels' words, and what a screen reader
 * is told. A callout beside the bar is a word or two (`short`); whole sentences go to the friend's line and to the
 * screen reader.
 */
export interface PiecesStrings extends ShellStrings {
  game: string;
  goal: (pieces: number, outline: Outline, turned: number) => string;
  goalShort: string;
  noClock: string;
  starMisses: (n: number) => string;
  starFirst: (n: number, of: number) => string;
  controlsKeys: string;
  controlsTouch: string;
  /** The friend's line: what is asked, how the game helps after a slip, and the small things said along the way. */
  ask: (outline: Outline, turning: boolean) => string;
  help: (slip: Slip) => string;
  handShows: string;
  pick: string;
  practice: string;
  practiceDone: string;
  /** What is shouted beside the bar: a word or two. */
  short: { done: string; practice: string };
  shape: (shape: Shape) => string;
  hue: (hue: Hue) => string;
  /** The names a screen reader gives the things on the board. */
  label: {
    piece: (shape: string, hue: string, size: string) => string;
    held: (piece: string) => string;
    placed: (piece: string) => string;
    slot: (shape: string, size: string) => string;
    colourSlot: (shape: string, hue: string, size: string) => string;
    shadowSlot: (n: number) => string;
    size: (n: number, of: number) => string;
    turn: string;
    tray: string;
    picture: string;
    put: (piece: string, left: number) => string;
  };
  /** The result's words for a lost level, which this game never shows: no level of it can be lost. */
  never: { title: string; hint: string };
  looks: { title: string; locked: (stars: number) => string };
  stats: ShellStrings['stats'] & { first: string };
  boardLabel: (p: { name: string; left: number; total: number; line: string; score: number; paused: boolean }) => string;
}

const shell = SHELL_STRINGS;

const RO_SHAPE: Record<Shape, string> = { circle: 'cerc', square: 'pătrat', triangle: 'triunghi', rect: 'dreptunghi', oval: 'oval', half: 'semicerc', star: 'stea', heart: 'inimă', right: 'triunghi cu colț drept', para: 'paralelogram' };
const EN_SHAPE: Record<Shape, string> = { circle: 'circle', square: 'square', triangle: 'triangle', rect: 'rectangle', oval: 'oval', half: 'half-circle', star: 'star', heart: 'heart', right: 'right-angled triangle', para: 'parallelogram' };
const RO_HUE: Record<Hue, string> = { red: 'roșu', orange: 'portocaliu', yellow: 'galben', green: 'verde', blue: 'albastru', purple: 'mov', pink: 'roz', brown: 'maro', cream: 'crem', grey: 'gri', teal: 'turcoaz' };
const EN_HUE: Record<Hue, string> = { red: 'red', orange: 'orange', yellow: 'yellow', green: 'green', blue: 'blue', purple: 'purple', pink: 'pink', brown: 'brown', cream: 'cream', grey: 'grey', teal: 'teal' };

const RO_KIND: Record<Outline, string> = { colour: 'Fiecare contur are culoarea bucățelei lui.', neutral: 'Contururile au toate aceeași culoare.', shadow: 'Se vede doar umbra imaginii.' };
const EN_KIND: Record<Outline, string> = { colour: 'Each outline has its piece’s colour.', neutral: 'The outlines are all one colour.', shadow: 'Only the picture’s shadow shows.' };

/** A star and a heart are feminine: „stea roșie”, „inimă portocalie”. The colour stands by the noun: „triunghi verde cu colț drept”. */
const RO_HUE_FEM: Partial<Record<string, string>> = { roșu: 'roșie', portocaliu: 'portocalie', galben: 'galbenă', albastru: 'albastră' };
const roPiece = (shape: string, hue: string): string => {
  const [noun, ...rest] = shape.split(' ');
  return [noun, noun === RO_SHAPE.star || noun === RO_SHAPE.heart ? RO_HUE_FEM[hue] ?? hue : hue, ...rest].join(' ');
};

/** A piece by its shape and colour alone („Triunghi portocaliu”): said aloud as it goes in, it teaches the name (D-207). */
const named = (piece: string): string => { const n = piece.replace(/^[^:]*:\s*/, ''); return n.charAt(0).toUpperCase() + n.slice(1); };

export const STRINGS: Record<Locale, PiecesStrings> = {
  ro: {
    ...shell.ro,
    game: 'Bucățele',
    goal: (pieces, outline, turned) => `${roCount(pieces, 'bucățică', 'bucățele')} de pus la loc. ${RO_KIND[outline]}${turned ? ` ${turned === 1 ? 'O bucățică stă întoarsă.' : `${roCount(turned, 'bucățică', 'bucățele')} stau întoarse.`}` : ''}`,
    goalShort: 'Bucățele',
    noClock: 'Nu e niciun ceas și nimic nu se pierde: o bucățică greșită se întoarce în tavă.',
    starMisses: (n) => (n === 1 ? 'Cel mult o încercare greșită' : `Cel mult ${n} încercări greșite`),
    starFirst: (n, of) => `${n} din ${of} bucățele, din prima încercare`,
    controlsKeys: 'Săgețile sau Tab mută cercul, Enter sau Spațiu ia și pune bucățica, R sau T o întoarce. P pune pauză.',
    controlsTouch: 'Trage fiecare bucățică pe conturul ei, sau atinge bucățica și apoi conturul. Unde bucățelele stau întoarse, atinge încă o dată bucățica aleasă ca să o întorci.',
    ask: (outline, turning) => (turning ? (outline === 'shadow' ? 'Întoarce bucățelele și umple umbra.' : 'Întoarce bucățelele și pune-le la loc.')
      : outline === 'colour' ? 'Pune fiecare bucățică pe conturul ei.' : outline === 'neutral' ? 'Potrivește bucățelele după formă.' : 'Unde stă fiecare bucățică în umbră?'),
    help: (slip) => (slip === 'shape' ? 'Caută conturul cu aceeași formă.' : slip === 'size' ? 'Caută conturul la fel de mare.' : slip === 'turn' ? 'Atinge bucățica și întoarce-o ca pe contur.' : 'Uite-i conturul! Încearcă acolo.'),
    handShows: 'Uite, mâna îți arată locul.',
    pick: 'Alege întâi o bucățică.',
    practice: 'Încă una mică, pentru exercițiu.',
    practiceDone: 'Bravo, așa se face!',
    short: { done: 'Bravo!', practice: 'Încă una' },
    shape: (shape) => RO_SHAPE[shape],
    hue: (hue) => RO_HUE[hue],
    label: {
      piece: (shape, hue, size) => `Bucățică: ${roPiece(shape, hue)}${size}`,
      held: (piece) => `${piece}, aleasă`,
      placed: (piece) => `${piece}, pusă la loc`,
      slot: (shape, size) => `Contur: ${shape}${size}`,
      colourSlot: (shape, hue, size) => `Contur ${hue}: ${shape}${size}`,
      shadowSlot: (n) => `Locul ${n} din umbră`,
      size: (n, of) => `, mărimea ${n} din ${of}`,
      turn: 'Întoarce bucățica un sfert',
      tray: 'Tava cu bucățele',
      picture: 'Imaginea',
      put: (piece, left) => `${named(piece)}. Bine! ${left === 0 ? 'Imaginea e gata.' : left === 1 ? 'A mai rămas una.' : left === 2 ? 'Au mai rămas două.' : `Au mai rămas ${left}.`}`,
    },
    never: { title: 'Mai încearcă', hint: 'Fără grabă: bucățelele te așteaptă.' },
    looks: { title: 'Masa ta de joacă', locked: (stars) => `Se deschide la ${roCount(stars, 'stea', 'stele')} câștigate în joc.` },
    stats: { ...shell.ro.stats, first: 'Din prima' },
    boardLabel: ({ name, left, total, line, score, paused }) => `Bucățele.${paused ? ' În pauză.' : ''} ${name}. ${left === 0 ? 'Imaginea e gata.' : `Mai sunt ${left} din ${roCount(total, 'bucățică', 'bucățele')}.`} ${line} Scor ${score}.`,
  },
  en: {
    ...shell.en,
    game: 'Bits and Pieces',
    goal: (pieces, outline, turned) => `${enCount(pieces, 'piece', 'pieces')} to put in place. ${EN_KIND[outline]}${turned ? ` ${turned === 1 ? 'One piece lies turned.' : `${turned} pieces lie turned.`}` : ''}`,
    goalShort: 'Pieces',
    noClock: 'There is no clock and nothing can be lost: a wrong piece glides back to the tray.',
    starMisses: (n) => (n === 1 ? 'One wrong try at most' : `${n} wrong tries at most`),
    starFirst: (n, of) => `${n} of ${of} pieces at the first try`,
    controlsKeys: 'The arrows or Tab move the ring, Enter or Space takes and puts a piece, R or T turns it. P pauses.',
    controlsTouch: 'Drag each piece onto its outline, or tap the piece and then the outline. Where pieces lie turned, tap the chosen piece once more to turn it.',
    ask: (outline, turning) => (turning ? (outline === 'shadow' ? 'Turn the pieces and fill the shadow.' : 'Turn the pieces and put them in place.')
      : outline === 'colour' ? 'Put each piece on its outline.' : outline === 'neutral' ? 'Match the pieces by shape.' : 'Where does each piece go in the shadow?'),
    help: (slip) => (slip === 'shape' ? 'Look for the outline with the same shape.' : slip === 'size' ? 'Look for the outline of the same size.' : slip === 'turn' ? 'Tap the piece and turn it to match the outline.' : 'There is its outline! Try there.'),
    handShows: 'Look, the hand shows the place.',
    pick: 'Pick a piece first.',
    practice: 'One more small one, for practice.',
    practiceDone: 'Well done, that’s the way!',
    short: { done: 'Well done!', practice: 'One more' },
    shape: (shape) => EN_SHAPE[shape],
    hue: (hue) => EN_HUE[hue],
    label: {
      piece: (shape, hue, size) => `Piece: ${hue} ${shape}${size}`,
      held: (piece) => `${piece}, chosen`,
      placed: (piece) => `${piece}, in place`,
      slot: (shape, size) => `Outline: ${shape}${size}`,
      colourSlot: (shape, hue, size) => `${hue[0]!.toUpperCase()}${hue.slice(1)} outline: ${shape}${size}`,
      shadowSlot: (n) => `Place ${n} in the shadow`,
      size: (n, of) => `, size ${n} of ${of}`,
      turn: 'Turn the piece a quarter',
      tray: 'The tray of pieces',
      picture: 'The picture',
      put: (piece, left) => `${named(piece)}. Good! ${left === 0 ? 'The picture is whole.' : left === 1 ? 'One left.' : `${left} left.`}`,
    },
    never: { title: 'Try again', hint: 'No hurry: the pieces will wait.' },
    looks: { title: 'Your play table', locked: (stars) => `Opens at ${enCount(stars, 'star', 'stars')} won in this game.` },
    stats: { ...shell.en.stats, first: 'First try' },
    boardLabel: ({ name, left, total, line, score, paused }) => `Bits and Pieces.${paused ? ' Paused.' : ''} ${name}. ${left === 0 ? 'The picture is whole.' : `${left} of ${enCount(total, 'piece', 'pieces')} left.`} ${line} Score ${score}.`,
  },
};
