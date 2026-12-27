import { ArrowLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import type { Locale } from '@poiana/shared';
import { FaceSign } from '@/games/Face';
import { GAMES, GAMES_PATH } from '@/games/registry';
import { useLibraryPage } from '@/design/useLibraryPage';
import { useGamification, useGamificationSync, useNow } from '@/platform/gamification';
import { useSettings } from '@/platform/settings/settingsStore';
import { useReducedMotionSetting } from '@/platform/settings/useReducedMotionSetting';
import { GamesFrame } from '@/screens/Games/Frame';
import { useDocumentTitle } from '@/ui/useDocumentTitle';
import { TwoFriends } from './DuoCard';
import { SeatSign } from './both/signs';
import { AT_ONCE, duoPath, fitsTwo, playsAtOnce } from './paths';
import { DUO_STRINGS } from './strings';
import { useAtOnce } from './useAtOnce';

/** `/jocuri/in-doi/`: the games two can play, as big pictures; a tap on one and the two are asked who they are. */
export function DuoGames() {
  const { t } = useTranslation('shell');
  useLibraryPage({ fluid: true });
  useGamificationSync();
  const locale = useSettings((s) => s.locale) as Locale;
  const still = useReducedMotionSetting(useSettings((s) => s.reducedMotion));
  const data = useGamification((d) => d);
  const now = useNow(30_000);
  const s = DUO_STRINGS[locale];
  const room = useAtOnce();
  useDocumentTitle(`${s.title} | ${t('seo.games').split(' | ').pop()}`);
  return (
    <GamesFrame titleId="duo-title" page="games" data={data} now={now} locale={locale} still={still}>
      <header className="slab-border flex min-w-0 flex-wrap items-center gap-x-6 gap-y-3 rounded-3xl bg-info-soft p-4 sm:px-6 short:py-2">
        <TwoFriends still={still} className="w-[clamp(150px,34%,240px)] shrink-0 max-[19rem]:w-full short:w-[132px]" />
        <div className="grid min-w-0 flex-1 basis-52 gap-1">
          <h1 id="duo-title" tabIndex={-1} className="text-display font-black text-heading outline-none [overflow-wrap:anywhere] short:text-h1">{s.title}</h1>
          <p className="max-w-prose text-body font-bold text-foreground">{s.list.lead}{room && ` ${s.list.leadBoth}`}</p>
        </div>
      </header>
      <ul aria-label={s.list.games} className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,8.75rem),1fr))] gap-3 sm:gap-4">
        {GAMES.filter((g) => fitsTwo(g.id)).map((g, i) => (
          <li key={g.id} className="grid min-w-0">
            <Link to={duoPath(g.slug)} state={room && playsAtOnce(g.id) ? AT_ONCE : undefined} data-pad-start={i ? undefined : ''}
              className="relative slab-border grid min-w-0 grid-cols-[minmax(0,1fr)] content-start justify-items-center gap-2 rounded-2xl bg-card px-2 py-4 text-center no-underline transition-[translate,background-color] duration-150 ease-out hover:bg-muted active:translate-y-0.5">
              {/* (from the top, so the faces of a row stand level whether or not a game has the sign under its name) */}
              {/* (the link is named by its own text: with a label beside it, what is read here was not in its name word for word) */}
              <span className="sr-only">{s.list.open(g.title[locale])}{room && playsAtOnce(g.id) && `. ${s.list.both}`}</span>
              <FaceSign game={g} className="size-22 rounded-xl short:size-16" />
              <span aria-hidden className="text-h3 leading-tight font-black text-heading [overflow-wrap:anywhere]">{g.title[locale]}</span>
              {room && playsAtOnce(g.id) && (
                <span aria-hidden data-at-once="" className="flex min-w-0 items-center gap-1.5 rounded-full bg-info-soft py-1 pr-3 pl-2 text-left text-small leading-tight font-extrabold text-heading"><SeatSign seat="side" className="h-[26px] w-auto shrink-0" />{s.list.both}</span>
              )}
            </Link>
          </li>
        ))}
      </ul>
      <Link to={GAMES_PATH} data-pad-back="" className="inline-flex min-h-11 items-center gap-2 justify-self-start text-body font-extrabold text-heading no-underline hover:opacity-75"><ArrowLeft aria-hidden className="size-6 stroke-[3]" />{s.list.back}</Link>
    </GamesFrame>
  );
}
