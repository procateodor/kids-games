import { Link } from 'react-router';
import type { ReactNode } from 'react';
import type { Locale } from '@poiana/shared';
import { PROFILE_PATH } from '@/games/paths';
import { MyFace } from './MyFace';
import { nameFor, nameText } from './names';
import { useAvatar } from './store';

const WORDS = { ro: { invite: 'Fă-ți personajul', mine: 'Personajul tău' }, en: { invite: 'Make your character', mine: 'Your character' } };

/** The name the child goes by here; none before there is a character. */
const useMyName = (locale: Locale): string | null => useAvatar((s) => s.look && nameText(s.name ?? nameFor(s.look.pieces.kind), locale));

/** The way from the league to the child's own page: their face and name, or, before there is a character, one quiet invitation. */
export function ToMe({ locale }: { locale: Locale }) {
  const name = useMyName(locale);
  const words = WORDS[locale];
  return (
    <Link to={PROFILE_PATH} data-to-me="" aria-label={name ? `${words.mine}: ${name}` : undefined}
      className="inline-flex min-h-14 max-w-full items-center gap-2 rounded-2xl border-2 border-border bg-card py-1 pr-4 pl-2 text-small leading-tight font-extrabold text-heading tap hover:bg-muted">
      <MyFace size={40} />
      <span className="min-w-0 [overflow-wrap:anywhere]">{name ?? words.invite}</span>
    </Link>
  );
}

/** The child's own row in the league's table: „Tu” and the name they chose, the medal they wear, and a way to their page as wide as the face beside it too. */
export function YourRow({ you, locale, medal }: { you: string; locale: Locale; medal?: ReactNode }) {
  const name = useMyName(locale);
  return (
    <Link to={PROFILE_PATH} className="tap relative grid min-h-11 content-center max-[19rem]:py-0.5 after:absolute after:inset-y-0 after:right-0 after:-left-16">
      <span className="flex items-center gap-1.5">{you}{medal}</span>
      {name && <span className="text-small font-bold">{name}</span>}
    </Link>
  );
}
