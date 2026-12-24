import type { Locale } from '../kit/types';

/** What each picture is, told without saying it: for a child who hears the game and does not see it, and for the friend's voice when a picture is touched. */
export const CLUES: Record<Locale, Record<string, string>> = {
  ro: {
    cal: 'Are coamă și galopează.', lac: 'O apă liniștită, mai mică decât marea.', sac: 'În el cari cartofi sau nuci.', ace: 'Sunt subțiri și cu ele coși.', ceas: 'Îți arată cât e ora.',
    castel: 'Casa cu turnuri a regelui.', stea: 'Strălucește noaptea pe cer.',
  },
  en: {
    top: 'A toy that spins and spins.', pot: 'You cook soup in it.', star: 'It twinkles in the night sky.', rat: 'Like a mouse, only bigger.', art: 'What a painter makes.',
    planet: 'A round world that goes round the sun.', plate: 'You eat your lunch from it.', plant: 'It is green and grows in a pot.', ant: 'A tiny insect that works all day.', pen: 'You write with it, in ink.', pan: 'You fry pancakes in it.', tap: 'Turn it and water comes.', net: 'You catch butterflies in it.',
  },
};
