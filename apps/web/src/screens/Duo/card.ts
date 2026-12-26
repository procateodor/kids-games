import type { Locale } from '@poiana/shared';

/** The words of the card that leads to „În doi”: apart from the rest, as other pages carry them. */
export const DUO_CARD: Readonly<Record<Locale, { title: string; about: string; /** … where both can play at the same time as well. */ both: string }>> = {
  ro: { title: 'În doi', about: 'Doi copii, un singur ecran: jucați pe rând!', both: 'Doi copii, un singur ecran: pe rând sau amândoi deodată!' },
  en: { title: 'Two players', about: 'Two children, one screen: take turns!', both: 'Two children, one screen: take turns, or play at the same time!' },
};
