import { useTranslation } from 'react-i18next';
import type { Locale } from '@poiana/shared';
import { useGamification, useGamificationSync, useNow } from '@/platform/gamification';
import { useSettings } from '@/platform/settings/settingsStore';
import { useReducedMotionSetting } from '@/platform/settings/useReducedMotionSetting';
import { useLibraryPage } from '@/design/useLibraryPage';
import { useDocumentTitle } from '@/ui/useDocumentTitle';
import { GamesFrame } from './Frame';
import { LeagueBoard } from './Side';

/**
 * `/jocuri/clasament/`, the leaderboard: the week's league on a page of its own (D-128), as Duolingo's leaderboard: the tiers, this week's
 * as the title, the time left and the whole table; the right-hand panel says what the league is.
 */
export function LeaguePage() {
  const { t } = useTranslation('shell');
  useDocumentTitle(t('seo.league'));
  useLibraryPage({ fluid: true });
  useGamificationSync();
  const locale = useSettings((s) => s.locale) as Locale;
  const still = useReducedMotionSetting(useSettings((s) => s.reducedMotion));
  const data = useGamification((d) => d);
  const now = useNow(30_000);
  return (
    <GamesFrame titleId="league-title" page="league" data={data} now={now} locale={locale} still={still}>
      <LeagueBoard data={data} now={now} locale={locale} titleId="league-title" still={still} />
    </GamesFrame>
  );
}
