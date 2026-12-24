import { useHub } from '@/platform/hub/hubStore';
import { useTranslation } from 'react-i18next';
import { ChestArt } from '@poiana/ui';
import type { Locale } from '@poiana/shared';
import { useGamification, useGamificationSync, useNow } from '@/platform/gamification';
import { useSettings } from '@/platform/settings/settingsStore';
import { useReducedMotionSetting } from '@/platform/settings/useReducedMotionSetting';
import { useLibraryPage } from '@/design/useLibraryPage';
import { useDocumentTitle } from '@/ui/useDocumentTitle';
import { GamesFrame } from './Frame';
import { Collection } from './Collection';
import { AchievementGrid, QuestList } from './Side';
import { GAMES_STRINGS } from './strings';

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
  return (
    <GamesFrame titleId="quests-title" page="quests" data={data} now={now} locale={locale} still={still}>
      <header className="flex items-center gap-4 overflow-hidden rounded-3xl bg-purple-700 p-5 max-[19rem]:p-3 text-white sm:p-6">
        <div className="grid min-w-0 flex-1 gap-2">
          <h1 id="quests-title" tabIndex={-1} className="text-display font-black text-white outline-none max-[12rem]:text-h2">{s.questsPage.title}</h1>
          <p className="text-body font-bold text-white">{s.questsPage.lead}</p>
        </div>
        <ChestArt size={104} state="ready" aria-hidden className="max-sm:hidden" />
      </header>
      <section aria-labelledby="daily-title" className="grid gap-3">
        <h2 id="daily-title" className="text-h2 font-black text-heading">{s.quests.title}</h2>
        <div className="slab-border rounded-2xl bg-card px-5 py-4 max-[19rem]:px-3"><QuestList data={data} now={now} locale={locale} s={s} played={played} /></div>
      </section>
      <Collection data={data} locale={locale} />
      <section aria-labelledby="badges-title" className="grid grid-cols-[minmax(0,1fr)] gap-3">
        <h2 id="badges-title" className="text-h2 font-black text-heading">{s.achievements.title}</h2>
        <AchievementGrid data={data} locale={locale} s={s} className="grid-cols-[minmax(0,1fr)] sm:grid-cols-2" />
      </section>
    </GamesFrame>
  );
}
