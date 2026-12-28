import { formatCount } from '@poiana/ui';
import type { Locale } from '@poiana/shared';
import type { SignId } from '@/avatar/closet';
import type { DrawerId, Stance } from '@/avatar/types';
import type { Way } from '@/avatar/unlock';
import { enCount, roCount } from '@/games/kit/strings';

/** The sign of a drawer, and the one that is there only when something was won. */
export type OpenId = SignId | 'new';

export interface ProfileStrings {
  title: string;
  /** The character for whoever cannot see it: its name, then what it wears. */
  figure: (name: string, look: string) => string;
  /** While a friend chosen by a grown-up stands in for the child. */
  make: string; holding: (friend: string) => string;
  /** The keys on the stage. */
  back: string; forward: string; surprise: string; rename: string;
  signs: { label: string; names: Record<OpenId, string> };
  /** The first key of a drawer that may stay empty. */
  none: Partial<Record<DrawerId, string>>;
  colour: string;
  /** Over the things still to be won. */
  toWin: string;
  /** What a thing asks („9 stele la Racheta”), and how much of it is there. */
  asks: (way: Way, game: string) => string; have: (way: Way) => string; left: (way: Way, game: string) => string;
  goThere: (game: string) => string; play: string; /** To the album, for what its full pages bring. */ album: string;
  /** What is bought with gems: over those keys, while one is tried on, and what the key says and answers. */
  forGems: string; trying: (name: string, price: string) => string; takeOff: string; buy: (price: string) => string; sure: string; short: (n: number) => string; bought: (name: string, left: string) => string; notKept: string;
  /** A long wish: over its key, on the key that marks it as the one saved for, and once it is so; its card on the page; the moment it is the child's. */
  wish: { title: string; save: string; saved: string; mine: string; drop: string; come: string };
  won: (names: readonly string[]) => string; fresh: string; toSee: (n: number) => string;
  stances: Record<Stance, string>;
  name: { noun: string; word: string; before: string; after: string; listen: string };
  card: { title: string; stars: (n: number) => string; best: string; empty: string; next: string };
}

const ro: ProfileStrings = {
  title: 'Profilul meu',
  figure: (name, look) => `${name}: ${look}`,
  make: 'Fă-ți personajul', holding: (n) => `${n} îți ține locul până îți faci personajul tău.`,
  back: 'Cum era înainte', forward: 'Înapoi la ce ai schimbat', surprise: 'Surprinde-mă', rename: 'Schimbă numele',
  signs: { label: 'Ce schimbăm?', names: {
    new: 'Nou!', kind: 'Cine sunt', sets: 'Costume', hat: 'Pălării', hair: 'Păr', glasses: 'Ochelari', clothes: 'Haine', back: 'Pe spate', hand: 'În mână',
    pal: 'Prieteni', scene: 'Locuri', eyes: 'Ochi', mouth: 'Zâmbet', marks: 'Semne', stance: 'Mișcare', name: 'Nume',
  } },
  none: { marks: 'Fără semne', hair: 'Fără păr', hat: 'Fără pălărie', glasses: 'Fără ochelari', clothes: 'Fără haine', back: 'Nimic pe spate', hand: 'Nimic în mână', pal: 'Doar eu' },
  colour: 'Culoare',
  toWin: 'De câștigat jucând',
  asks: ({ of, game, pages }, title) => (pages ? `${roCount(of, 'pagină plină', 'pagini pline')} în album` : `${roCount(of, 'stea', 'stele')} ${game ? `la ${title}` : 'în toate jocurile'}`),
  have: ({ have, of }) => `Ai ${formatCount(have, 'ro')} din ${formatCount(of, 'ro')}`,
  left: ({ have, of, game, pages }, title) => (pages ? `Încă ${of - have === 1 ? 'o pagină plină' : roCount(of - have, 'pagină plină', 'pagini pline')} în album` : `Încă ${of - have === 1 ? 'o stea' : roCount(of - have, 'stea', 'stele')} ${game ? `la ${title}` : 'în orice joc'}`),
  goThere: (title) => `Hai la ${title}`, play: 'Hai la joacă', album: 'Vezi albumul',
  forGems: 'Cu pietre prețioase', trying: (name, price) => `Probezi: ${name}. Costă ${price}.`, takeOff: 'Dă jos', buy: (price) => `Cumpără cu ${price}`, sure: 'Atinge iar ca să cumperi',
  short: (n) => `Îți mai trebuie ${roCount(n, 'piatră prețioasă', 'pietre prețioase')}`, bought: (name, left) => `Ai cumpărat: ${name}. Rămâne pentru totdeauna. Mai ai ${left}.`, notKept: 'Nu s-a putut păstra. Nu ai plătit nimic.',
  wish: { title: 'O dorință mare', save: 'Strâng pentru asta', saved: 'Strângi pentru asta', mine: 'Dorința mea', drop: 'Nu mai strâng pentru asta', come: 'Dorință împlinită!' },
  won: (names) => (names.length === 1 ? `Bravo! Ai câștigat: ${names[0]}` : `Bravo! Ai câștigat ${roCount(names.length, 'lucru nou', 'lucruri noi')}`), fresh: 'Nou',
  toSee: (n) => (n === 1 ? 'un lucru nou' : roCount(n, 'lucru nou', 'lucruri noi')),
  stances: { idle: 'Stă liniștit', wave: 'Face cu mâna', cheer: 'Sare de bucurie', celebrate: 'Face o piruetă', think: 'Se gândește', point: 'Arată ceva', sleep: 'Doarme' },
  name: { noun: 'Cine', word: 'Cum', before: 'Numele dinainte', after: 'Alt nume', listen: 'Ascultă numele' },
  card: { title: 'Cartonașul meu', stars: (n) => roCount(n, 'stea', 'stele'), best: 'Medaliile de pe cartonaș', empty: 'Joacă un nivel și aici vin stelele tale!', next: 'Urmează' },
};

const en: ProfileStrings = {
  title: 'My profile',
  figure: (name, look) => `${name}: ${look}`,
  make: 'Make your character', holding: (n) => `${n} is here for you until you make a character of your own.`,
  back: 'As it was before', forward: 'Forward again', surprise: 'Surprise me', rename: 'Change the name',
  signs: { label: 'What shall we change?', names: {
    new: 'New!', kind: 'Who I am', sets: 'Costumes', hat: 'Hats', hair: 'Hair', glasses: 'Glasses', clothes: 'Clothes', back: 'On my back', hand: 'In my hand',
    pal: 'Friends', scene: 'Places', eyes: 'Eyes', mouth: 'Smile', marks: 'Marks', stance: 'Moves', name: 'Name',
  } },
  none: { marks: 'No marks', hair: 'No hair', hat: 'No hat', glasses: 'No glasses', clothes: 'No clothes', back: 'Nothing on my back', hand: 'Nothing in my hand', pal: 'Just me' },
  colour: 'Colour',
  toWin: 'To win by playing',
  asks: ({ of, game, pages }, title) => (pages ? `${enCount(of, 'full page', 'full pages')} in the album` : `${enCount(of, 'star', 'stars')} in ${game ? title : 'all the games'}`),
  have: ({ have, of }) => `You have ${formatCount(have, 'en')} of ${formatCount(of, 'en')}`,
  left: ({ have, of, game, pages }, title) => (pages ? `${enCount(of - have, 'more full page', 'more full pages')} in the album` : `${enCount(of - have, 'more star', 'more stars')} in ${game ? title : 'any game'}`),
  goThere: (title) => `Play ${title}`, play: 'Go and play', album: 'See the album',
  forGems: 'For gems', trying: (name, price) => `Trying on: ${name}. It costs ${price}.`, takeOff: 'Take it off', buy: (price) => `Buy for ${price}`, sure: 'Tap again to buy',
  short: (n) => `You need ${enCount(n, 'more gem', 'more gems')}`, bought: (name, left) => `Yours for good: ${name}. You have ${left} left.`, notKept: 'It could not be kept. You paid nothing.',
  wish: { title: 'A big wish', save: 'Save up for this', saved: 'You are saving for this', mine: 'My wish', drop: 'Stop saving for this', come: 'Your wish came true!' },
  won: (names) => (names.length === 1 ? `Well done! You won: ${names[0]}` : `Well done! You won ${names.length} new things`), fresh: 'New',
  toSee: (n) => enCount(n, 'new thing', 'new things'),
  stances: { idle: 'Stands still', wave: 'Waves', cheer: 'Jumps for joy', celebrate: 'Does a twirl', think: 'Thinks', point: 'Points', sleep: 'Sleeps' },
  name: { noun: 'Who', word: 'What', before: 'The name before', after: 'Another name', listen: 'Hear the name' },
  card: { title: 'My card', stars: (n) => enCount(n, 'star', 'stars'), best: 'The medals on the card', empty: 'Play a level and your stars land here!', next: 'Up next' },
};

export const PROFILE_STRINGS: Record<Locale, ProfileStrings> = { ro, en };
