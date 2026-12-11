// The games as the app describes them: read at build time from the app's game files, so the site
// never says anything about a game that the app does not (doc 22 §9).
import type { Lang } from './i18n';

type Text = Record<Lang, string>;
export interface Game {
  id: string;
  order: number;
  title: Text;
  tagline: Text;
  description: Text;
  bands: { ageBand: string; label: Text }[];
  classroomIdeas: Text[];
}

const FILES = import.meta.glob<Game>('../../../web/src/content/games/*.json', { eager: true, import: 'default' });

export const GAMES: Game[] = Object.values(FILES).sort((a, b) => a.order - b.order);
