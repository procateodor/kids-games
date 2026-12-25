import type { Locale } from '../../kit/types';
import type { WordsRenderer } from '../render/renderer';
import { bookHere, fetchBook, type Book } from '../words';

/** What a table needs before it can be laid: the language's words, and what draws them. Both are fetched at the same time, in files of their own. */
export interface Laid { locale: Locale; book: Book; Drawing: typeof WordsRenderer }

let Drawing: typeof WordsRenderer | null = null;
export function tableHere(locale: Locale): Laid | null {
  const book = bookHere(locale);
  return book && Drawing && { locale, book, Drawing };
}
export async function fetchTable(locale: Locale): Promise<Laid> {
  const [book, drawing] = await Promise.all([fetchBook(locale), import('../render/renderer')]);
  Drawing = drawing.WordsRenderer;
  return { locale, book, Drawing };
}
