import { Suspense, lazy, useEffect } from 'react';
import { useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ChestArt } from '@poiana/ui';
import type { Locale } from '@poiana/shared';
import { useGamification, useGamificationSync, useNow } from '@/platform/gamification';
import { useHub } from '@/platform/hub/hubStore';
import { useSettings } from '@/platform/settings/settingsStore';
import { useReducedMotionSetting } from '@/platform/settings/useReducedMotionSetting';
import { useLibraryPage } from '@/design/useLibraryPage';
import { useDocumentTitle } from '@/ui/useDocumentTitle';
import { GamesFrame } from './Frame';
import { Collection } from './Collection';
import { MyMeadow } from './MyMeadow';
import { AchievementGrid, QuestList } from './Side';
import { GAMES_STRINGS } from './strings';

// (the drawings of the stickers are a file of their own; without the internet the page is whole without them)
const Album = lazy(() => import('@/album/Album').catch(() => ({ default: () => null })));

/** The places of the page an address may point at, each with its heading. */
const PLACES: Readonly<Record<string, string>> = { '#poiana': 'meadow-title', '#album': 'album-title' };

/**
 * `/jocuri/misiuni/`, the quests on a page of their own (D-128), as Duolingo's: a banner with a chest, today's quests
 * (and when new ones come), then what the child has gathered in every game, and the achievements, two to a row.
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
  // the hub's „the next thing in your meadow” leads to the meadow itself (after the page has taken its place at the top)
  const { hash } = useLocation();
  useEffect(() => {
    const title = PLACES[hash];
    if (!title) return undefined;
    let left = 40;
    let frame = 0;
    const go = () => {
      const place = document.getElementById(hash.slice(1));
      // (the album comes a moment after the page)
      if (!place) { if (left--) frame = requestAnimationFrame(go); return; }
      place.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });
      document.getElementById(title)?.focus({ preventScroll: true });
    };
    frame = requestAnimationFrame(() => { frame = requestAnimationFrame(go); });
    return () => cancelAnimationFrame(frame);
  }, [hash, still]);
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
      <Collection data={data} locale={locale} />
      <section aria-labelledby="badges-title" className="grid grid-cols-[minmax(0,1fr)] gap-3">
        <h2 id="badges-title" className="text-h2 font-black max-[12rem]:text-h3 text-heading">{s.achievements.title}</h2>
        <AchievementGrid data={data} locale={locale} s={s} className="grid-cols-[minmax(0,1fr)] sm:grid-cols-2" />
      </section>
    </GamesFrame>
  );
}
