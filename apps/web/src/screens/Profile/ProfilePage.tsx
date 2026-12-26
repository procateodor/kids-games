import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Locale } from '@poiana/shared';
import { myFriend } from '@/avatar/friend';
import { useAvatar } from '@/avatar/store';
import { openCloset, useCloset } from '@/avatar/useCloset';
import { useLibraryPage } from '@/design/useLibraryPage';
import { useGamification, useGamificationSync, useNow } from '@/platform/gamification';
import { useSettings } from '@/platform/settings/settingsStore';
import { useReducedMotionSetting } from '@/platform/settings/useReducedMotionSetting';
import { Collection, isTall } from '@/screens/Games/Collection';
import { GamesFrame } from '@/screens/Games/Frame';
import { AchievementGrid } from '@/screens/Games/Side';
import { GAMES_STRINGS } from '@/screens/Games/strings';
import { usePlace } from '@/screens/Games/usePlace';
import { useDocumentTitle } from '@/ui/useDocumentTitle';
import { Dressing } from './Dressing';
import { NextPiece, ProfileCard } from './ProfileCard';
import { Standin } from './Standin';
import { PROFILE_STRINGS } from './strings';

// (asked for with the page's own code, not after its first picture)
void openCloset().catch(() => {});

/** The place of the page an address may point at (the quests' page does), with its heading. */
const PLACES: Readonly<Record<string, string>> = { '#colectia': 'collection-title' };

/**
 * `/jocuri/profil/`, „Profilul meu”: the child's character, dressed up out of a wardrobe of drawers, then the card to be
 * proud of, and what the child has gathered in every game. Before the first run of all there is only the character and
 * its card: numbers that are all nought come with the first run, as on the other pages.
 */
export function ProfilePage() {
  const { t } = useTranslation('shell');
  useDocumentTitle(t('seo.profile'));
  useLibraryPage({ fluid: true });
  useGamificationSync();
  const locale = useSettings((s) => s.locale) as Locale;
  const still = useReducedMotionSetting(useSettings((s) => s.reducedMotion));
  const data = useGamification((d) => d);
  const now = useNow(30_000);
  const closet = useCloset();
  const s = GAMES_STRINGS[locale];
  const made = useAvatar((a) => !!a.look);
  const friend = made ? null : myFriend();
  const [making, setMaking] = useState(false);
  // (the key that was pressed is gone: the page goes on from its heading)
  useEffect(() => { if (making) document.getElementById('me-title')?.focus({ preventScroll: true }); }, [making]);
  const played = data.stats.runs > 0 || data.xp.total > 0;
  const tall = isTall(data);
  usePlace(PLACES, still);
  return (
    <GamesFrame titleId="me-title" page="me" data={data} now={now} locale={locale} still={still}>
      {friend && !making ? <Standin friend={friend} closet={closet} titleId="me-title" s={PROFILE_STRINGS[locale]} still={still} onMake={() => setMaking(true)} />
        : <Dressing closet={closet} data={data} locale={locale} still={still} titleId="me-title" />}
      <div className={played ? 'grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-2 lg:gap-10' : 'grid max-w-2xl grid-cols-[minmax(0,1fr)] gap-8'}>
        {/* (what comes next stands in the shorter column: beside the card of a child who has just begun, under it later) */}
        <div className="grid grid-cols-[minmax(0,1fr)] content-start gap-8">
          <ProfileCard closet={closet} data={data} now={now} locale={locale} friend={friend} />
          {tall && <NextPiece closet={closet} data={data} locale={locale} />}
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)] content-start gap-8">
          {!tall && <NextPiece closet={closet} data={data} locale={locale} />}
          {played && <Collection data={data} locale={locale} />}
        </div>
      </div>
      {played && (
        <section aria-labelledby="badges-title" className="grid grid-cols-[minmax(0,1fr)] gap-3">
          <h2 id="badges-title" className="text-h2 font-black max-[12rem]:text-h3 text-heading">{s.achievements.title}</h2>
          <AchievementGrid data={data} locale={locale} s={s} className="grid-cols-[minmax(0,1fr)] sm:grid-cols-2 lg:grid-cols-3" />
        </section>
      )}
    </GamesFrame>
  );
}
