import type { Pictures } from './types';

/**
 * The small moving pictures of the tips (kit/friend/pictures.board.tsx), for the card of a level lost: fetched as soon as a
 * tip is noted, so that the card has its picture from its first moment. An empty list where they could not be fetched: the words are there.
 */
let drawings: Pictures | null = null;
export const drawnNow = (): Pictures | null => drawings;
export const askDrawn = (): Promise<Pictures> => (drawings ? Promise.resolve(drawings) : import('./pictures.board').then((m) => (drawings = m.PICTURES_BOARD), () => ({})));
