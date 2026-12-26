import type { Locale } from '@poiana/shared';
import { roDe } from '@/platform/gamification';

export interface AlbumWords {
  title: string;
  /** Under the album's name. */
  count(n: number, of: number): string;
  /** On a game's own page. */
  inGame: string;
  /** A page of the album: its game and how many of its places are filled. */
  page(game: string, n: number, of: number): string;
  pages: string; before: string; after: string; full: string;
  /** A place's name for a screen reader: filled, or empty with what it asks. */
  here(name: string): string; empty(name: string, ask: string): string;
  go: string; look: string; say: string;
  won(name: string): string; wonMore(name: string, more: number): string; pill: string;
  all: string;
}

const enStickers = (n: number) => (n === 1 ? '1 sticker' : `${n} stickers`);
export const ALBUM_WORDS: Record<Locale, AlbumWords> = {
  ro: {
    title: 'Albumul Poienii', count: (n, of) => `${n === 1 ? 'Un abțibild' : `${roDe(n)} abțibilduri`} din ${of}`,
    inGame: 'Abțibildurile jocului', page: (game, n, of) => `${game}: ${n} din ${of}`,
    pages: 'Paginile albumului', before: 'Pagina dinainte', after: 'Pagina următoare', full: 'Pagină plină!',
    here: (name) => `${name}. E în album!`, empty: (name, ask) => `Loc gol: ${name}. ${ask}`,
    go: 'Hai să-l iei', look: 'Vezi albumul', say: 'Spune-mi ce cere',
    won: (name) => `Abțibild nou: ${name}`, wonMore: (name, more) => `Abțibilduri noi: ${name} și încă ${more === 1 ? 'unul' : more}`, pill: 'Abțibild nou',
    all: 'Albumul e plin. Ce frumos arată!',
  },
  en: {
    title: 'The Meadow Album', count: (n, of) => `${enStickers(n)} of ${of}`,
    inGame: 'The game’s stickers', page: (game, n, of) => `${game}: ${n} of ${of}`,
    pages: 'The album’s pages', before: 'The page before', after: 'The next page', full: 'Full page!',
    here: (name) => `${name}. It is in the album!`, empty: (name, ask) => `Empty place: ${name}. ${ask}`,
    go: 'Go and win it', look: 'See the album', say: 'Tell me what it asks',
    won: (name) => `New sticker: ${name}`, wonMore: (name, more) => `New stickers: ${name} and ${more} more`, pill: 'New sticker',
    all: 'The album is full. How lovely it looks!',
  },
};
