import type { Locale } from '@poiana/shared';
import type { Colour } from '../types';
import type { Tones } from './draw';

/* The colours a part may have, each in its three tones. `swatch`, the colour of its key, is the colour itself. */

export interface Dye extends Colour, Tones {}
const dye = (id: string, ro: string, en: string, c: string, d: string, l: string): Dye => ({ id, name: { ro, en } satisfies Record<Locale, string>, swatch: c, c, d, l });

/** Skins, lightest to deepest: said by how light they are, nothing else. */
export const SKINS: readonly Dye[] = [
  dye('skin1', 'Foarte deschisă', 'Very light', '#ffe0ca', '#f0b996', '#fff1e6'),
  dye('skin2', 'Deschisă', 'Light', '#fbcfa8', '#e3a475', '#ffe8d3'),
  dye('skin3', 'Aurie', 'Golden', '#f0bd86', '#d1935a', '#ffe1bd'),
  dye('skin4', 'Măslinie', 'Olive', '#dba66e', '#b67c45', '#f5d3a8'),
  dye('skin5', 'Arămie', 'Tan', '#c68a56', '#9d6334', '#e8bd90'),
  dye('skin6', 'Brună', 'Brown', '#a86d40', '#7f4b27', '#d39d70'),
  dye('skin7', 'Închisă', 'Dark', '#875334', '#61361e', '#b98360'),
  dye('skin8', 'Foarte închisă', 'Very dark', '#6b4230', '#4a2a1c', '#a0715a'),
];

export const FURS: readonly Dye[] = [
  dye('orange', 'Portocaliu', 'Orange', '#f7913a', '#cc6a1a', '#ffe8cc'),
  dye('brown', 'Maro', 'Brown', '#b0794a', '#82532d', '#eccda6'),
  dye('sand', 'Nisip', 'Sand', '#e6c492', '#c09762', '#fdf0d8'),
  dye('grey', 'Gri', 'Grey', '#a6b3c0', '#7c8b9b', '#eaf0f5'),
  dye('night', 'Noapte', 'Midnight', '#59627a', '#3d455b', '#b9c3d6'),
  dye('cream', 'Crem', 'Cream', '#f3e9d8', '#d2c1a4', '#ffffff'),
  dye('red', 'Roșu', 'Red', '#f0645a', '#c23f3a', '#ffd9d2'),
  dye('pink', 'Roz', 'Pink', '#ff9dc8', '#de6ea3', '#ffe4f1'),
  dye('purple', 'Mov', 'Purple', '#b88df0', '#8c62c8', '#ecdffd'),
  dye('blue', 'Albastru', 'Blue', '#5fb8f2', '#3690cc', '#d6f0ff'),
  dye('teal', 'Turcoaz', 'Teal', '#40cbb8', '#219c8c', '#d0f6ef'),
  dye('green', 'Verde', 'Green', '#83cb4e', '#5b9c2d', '#e3f7cf'),
  dye('yellow', 'Galben', 'Yellow', '#ffcf4a', '#d99e1b', '#fff3c9'),
];

export const HAIRS: readonly Dye[] = [
  dye('black', 'Negru', 'Black', '#3a3543', '#24212c', '#5d566b'),
  dye('dark', 'Brunet', 'Dark brown', '#54362a', '#38221a', '#7a5344'),
  dye('chestnut', 'Castaniu', 'Chestnut', '#85532f', '#5f381d', '#ab744a'),
  dye('red', 'Roșcat', 'Ginger', '#e0743a', '#b45322', '#f59c66'),
  dye('honey', 'Miere', 'Honey', '#dba24b', '#b27b2a', '#f2c47c'),
  dye('blond', 'Blond', 'Blond', '#f8d574', '#d9ac40', '#fdeab0'),
  dye('silver', 'Argintiu', 'Silver', '#cbd5e0', '#9fadbd', '#edf2f7'),
  dye('pink', 'Roz', 'Pink', '#ff86c3', '#dd5a9c', '#ffb8dc'),
  dye('purple', 'Mov', 'Purple', '#a97be6', '#7f53bd', '#cdabf7'),
  dye('blue', 'Albastru', 'Blue', '#38aeee', '#1a84c2', '#83d0fa'),
  dye('green', 'Verde', 'Green', '#5fc26a', '#3a9447', '#9be0a2'),
  dye('fire', 'Roșu aprins', 'Bright red', '#f0504a', '#bf302c', '#fa8a84'),
];

export const CLOTHS: readonly Dye[] = [
  dye('red', 'Roșu', 'Red', '#ff5c5c', '#d43a3a', '#ffd3d0'),
  dye('orange', 'Portocaliu', 'Orange', '#ff9d33', '#d97715', '#ffe6bd'),
  dye('yellow', 'Galben', 'Yellow', '#ffd23f', '#dfa50c', '#fff4c7'),
  dye('green', 'Verde', 'Green', '#6ccb3c', '#479c1c', '#e0f7ce'),
  dye('forest', 'Verde de brad', 'Forest green', '#33945f', '#1f6c43', '#c9eeda'),
  dye('teal', 'Turcoaz', 'Teal', '#2fc5bf', '#179590', '#cdf5f2'),
  dye('blue', 'Albastru', 'Blue', '#2fabef', '#177fbe', '#d3f0ff'),
  dye('navy', 'Bleumarin', 'Navy', '#4464ad', '#2d4785', '#d5dff6'),
  dye('purple', 'Mov', 'Purple', '#a97be3', '#7e52ba', '#eaddfc'),
  dye('pink', 'Roz', 'Pink', '#ff80ba', '#db5394', '#ffdfee'),
  dye('cream', 'Crem', 'Cream', '#f5e8cf', '#d5c09c', '#fffbf2'),
  dye('grey', 'Gri', 'Grey', '#8d9bab', '#687585', '#e3e9ef'),
];
