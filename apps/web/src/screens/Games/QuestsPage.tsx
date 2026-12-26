import { Suspense, lazy } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ChevronRight } from 'lucide-react';
import { ChestArt, TrophyIcon } from '@poiana/ui';
import type { Locale } from '@poiana/shared';
import { PROFILE_PATH } from '@/games/paths';
import { useGamification, useGamificationSync, useNow } from '@/platform/gamification';
import { useHub } from '@/platform/hub/hubStore';
import { useSettings } from '@/platform/settings/settingsStore';
import { useReducedMotionSetting } from '@/platform/settings/useReducedMotionSetting';
import { useLibraryPage } from '@/design/useLibraryPage';
import { useDocumentTitle } from '@/ui/useDocumentTitle';
import { GamesFrame } from './Frame';
import { MyMeadow } from './MyMeadow';
import { QuestList } from './Side';
import { GAMES_STRINGS } from './strings';
import { usePlace } from './usePlace';

// (the drawings of the stickers are a file of their own; without the internet the page is whole without them)
const Album = lazy(() => import('@/album/Album').catch(() => ({ default: () => null })));

/** The places of the page an address may point at, each with its heading. */
const PLACES: Readonly<Record<string, string>> = { '#poiana': 'meadow-title', '#album': 'album-title' };

/**
 * `/jocuri/misiuni/`, the quests on a page of their own (D-128), as Duolingo's: a banner with a chest, today's quests
 * (and when new ones come), then what grows by playing, the meadow and the album, and the way to what is already won (D-263).
 */
export function QuestsPage() {
  const { t } = useTranslation('shell');
  useDocumentTitle(t('seo.quests'));
  useLibraryPage({ fluid: true });
  useGamificationSync();
  const locale = useSettings((s) => s.locale) as Locale;
  const still = useReducedMotionSetting(useSettings((s) => s.reducedMotion));
  const data = useGamification((d) => d);
  const now = useNow(30_000);
  const played = useHub((h) => h.played);
  const s = GAMES_STRINGS[locale];
  // the hub's „the next thing in your meadow” leads to the meadow itself
  usePlace(PLACES, still);
  return (
    <GamesFrame titleId="quests-title" page="quests" data={data} now={now} locale={locale} still={still}>
      {/* the chest beside the name; on a phone the line runs under both */}
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 overflow-hidden rounded-3xl bg-purple-700 p-5 text-white max-[19rem]:p-3 sm:p-6">
        <h1 id="quests-title" tabIndex={-1} className="text-display font-black text-white outline-none max-[12rem]:text-h2 sm:self-end">{s.questsPage.title}</h1>
        <ChestArt size={104} state="ready" aria-hidden className="max-sm:-my-2 max-sm:size-16 max-[19rem]:hidden sm:col-start-2 sm:row-span-2 sm:row-start-1" />
        <p className="text-body font-bold text-white max-sm:col-span-2 sm:self-start">{s.questsPage.lead}</p>
      </header>
      <section aria-labelledby="daily-title" className="grid grid-cols-[minmax(0,1fr)] gap-3">
        <h2 id="daily-title" className="text-h2 font-black text-heading">{s.quests.title}</h2>
        <div className="slab-border rounded-2xl bg-card px-5 py-4 max-[19rem]:px-3"><QuestList data={data} now={now} locale={locale} s={s} played={played} /></div>
      </section>
      <MyMeadow data={data} now={now} locale={locale} still={still} />
      <Suspense fallback={<div className="h-128" />}><Album data={data} played={played} locale={locale} still={still} /></Suspense>
      {/* (what is already won has one home, the child's own page: it stood here too, whole, and the page was five screens long) */}
      {(data.stats.runs > 0 || data.xp.total > 0) && (
        <Link to={`${PROFILE_PATH}#colectia`} data-to-collection="" className="slab-border flex min-h-14 items-center gap-3 rounded-2xl bg-card p-4 text-body font-extrabold text-heading no-underline transition-colors hover:bg-muted max-[19rem]:p-3">
          <TrophyIcon aria-hidden className="size-8 shrink-0" />
          <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{s.questsPage.mine}</span>
          <ChevronRight aria-hidden className="size-5 shrink-0" />
        </Link>
      )}
    </GamesFrame>
  );
}
