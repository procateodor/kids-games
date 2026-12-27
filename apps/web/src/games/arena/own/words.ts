import type { Locale, Text } from '../../kit/types';

/** Each animal's own move (D-285), in the order of the engine's list: its name, short enough for a key, and what it does in a few words. */
export interface OwnWords { name: Text; about: Text }
export const OWN_WORDS: readonly OwnWords[] = [
  { name: { ro: 'Trambulina', en: 'Big Bounce' }, about: { ro: 'bați cu picioarele în buștean și rivalul zboară doi pași; ajunge și de la trei pași', en: 'you stamp on the log and the rival flies two spots; it works from three spots away' } },
  { name: { ro: 'Burtica', en: 'Belly Bump' }, about: { ro: 'cea mai tare: rivalul sare de pe burta ta doi pași înapoi', en: 'the strongest: the rival bounces off your belly, two spots back' } },
  { name: { ro: 'Saltul mare', en: 'Great Leap' }, about: { ro: 'sari chiar și de la patru pași și împingi rivalul doi pași', en: 'you leap from as far as four spots and push the rival two back' } },
  { name: { ro: 'Păcăleala', en: 'The Trick' }, about: { ro: 'rivalul se uită în sus și alunecă doi pași; rămâne zăpăcit', en: 'the rival looks up and slides two spots back; it stays flustered' } },
  { name: { ro: 'Ghemul', en: 'Roll-Up' }, about: { ro: 'te rostogolești în rival și îl muți doi pași; apoi stai proptit', en: 'you roll into the rival and move it two spots; then you stay braced' } },
  { name: { ro: 'Stropeala', en: 'Big Splash' }, about: { ro: 'un tub plin cu apă: rivalul dă doi pași înapoi și pierde 3 suflu', en: 'a noodle full of water: the rival goes two spots back and loses 3 breath' } },
  { name: { ro: 'Caruselul', en: 'Merry-Go-Round' }, about: { ro: 'alergi în jurul rivalului până amețește și dă doi pași înapoi', en: 'you run round the rival until it is dizzy and goes two spots back' } },
  { name: { ro: 'Ochii mari', en: 'Big Eyes' }, about: { ro: 'te uiți la rival și el pleacă în vârful picioarelor, doi pași; ajunge de la patru pași', en: 'you look at the rival and it tiptoes two spots back; it works from four spots away' } },
  { name: { ro: 'Coada', en: 'Tail Slap' }, about: { ro: 'plesnești bușteanul cu coada: rivalul saltă doi pași și pierde 2 suflu', en: 'you slap the log with your tail: the rival hops two spots back and loses 2 breath' } },
  { name: { ro: 'Fâlfâitul', en: 'Wing Flap' }, about: { ro: 'bați din aripi și îl sufli doi pași; ajunge și de la trei pași', en: 'you flap your wings and blow the rival two spots back; it works from three spots away' } },
  { name: { ro: 'Gâdilici', en: 'Tickle Feet' }, about: { ro: 'îi gâdili tălpile: rivalul râde, dă doi pași înapoi și pierde 3 suflu', en: 'you tickle its feet: the rival laughs, goes two spots back and loses 3 breath' } },
  { name: { ro: 'Avântul', en: 'The Charge' }, about: { ro: 'vii ca vântul de la patru pași și împingi rivalul doi pași', en: 'you come like the wind from four spots away and push the rival two back' } },
];

/** What is said about it: its flowers as they open, how they stand for a screen reader, and the small pictures of the start panel. */
export const OWN_SAY: Record<Locale, { title: (name: string) => string; ready: string; got: (name: string) => string; opened: (n: number) => string; board: (n: number, name: string) => string; how: (name: string) => string; mine: (name: string, about: string) => string; cheer: string; cheered: (gain: number) => string }> = {
  ro: {
    title: (name) => `Mișcarea ta: ${name}`,
    ready: 'Mișcarea ta!',
    got: (name) => `Trei flori! Ai mișcarea ta: ${name}.`,
    opened: (n) => `${n === 1 ? 'O floare e deschisă' : `${n} flori sunt deschise`} din 3.`,
    board: (n, name) => (n >= 3 ? ` Mișcarea ta e gata: ${name}.` : ` Flori deschise: ${n} din 3.`),
    how: (name) => `Ghionturile reușite deschid flori. Trei flori: mișcarea ta, ${name}!`,
    mine: (name, about) => `Mișcarea lui: ${name} (${about}).`,
    cheer: 'publicul a văzut medalia și te aclamă sigur: îți revii puțin, iar mișcarea ta trimite rivalul cu un pas mai departe',
    cheered: (gain) => `Publicul te aclamă${gain > 0 ? `: +${gain} echilibru` : ''}! Mișcarea ta bate acum cu un pas mai departe.`,
  },
  en: {
    title: (name) => `Your own move: ${name}`,
    ready: 'Your own move!',
    got: (name) => `Three flowers! You have your own move: ${name}.`,
    opened: (n) => `${n} of 3 flowers ${n === 1 ? 'is' : 'are'} open.`,
    board: (n, name) => (n >= 3 ? ` Your own move is ready: ${name}.` : ` Flowers open: ${n} of 3.`),
    how: (name) => `Nudges that land open flowers. Three flowers: your own move, ${name}!`,
    mine: (name, about) => `Its own move: ${name} (${about}).`,
    cheer: 'the crowd has seen the medal and is sure to cheer: you steady yourself, and your own move sends the rival one spot further',
    cheered: (gain) => `The crowd cheers for you${gain > 0 ? `: +${gain} balance` : ''}! Your own move now goes one spot further.`,
  },
};
