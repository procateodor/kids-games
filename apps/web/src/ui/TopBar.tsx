import type { ReactNode } from 'react';
import { Link } from 'react-router';
import clsx from 'clsx';
import { HOME_STATE } from '@/app/home';
import type { IconName } from './icons/Icon';
import { PillGroup, PillLink } from './Pill';
import css from './TopBar.module.css';

export interface TopBarNavItem { to: string; label: string; icon: IconName }

/**
 * The one top bar of the app (D-104): the landing's and every page's. The logo (it opens the landing, also for a
 * returning visitor: HOME_STATE), the navigation in one glass pill, and the tools at the end (theme and language on
 * the landing; theme, language, „Mod clasă” and Settings on the app's pages), every control a 44 px glass pill (72 px
 * in classroom mode, on the whiteboard). `navFrom`: the width from which the navigation pill shows (the landing has
 * its own way in below 900 px; the app's pages have a bottom bar below 600 px).
 */
export function TopBar({ nav, navLabel, homeLabel, tools, navFrom = 600, logo = 'word', onHome, onNavigate, className }: {
  nav: TopBarNavItem[]; navLabel: string; homeLabel: string; tools: ReactNode; navFrom?: 600 | 900;
  /** `leafOnPhones` (the landing, whose bar holds two pickers): the leaf alone under 600 px, no logo under 360 px. */
  logo?: 'word' | 'leafOnPhones';
  onHome?(): void; onNavigate?(): void; className?: string;
}) {
  return (
    <div className={clsx(css.bar, logo === 'leafOnPhones' && css.leafOnPhones, className)}>
      <div className={css.start}>
        <Link to="/" state={HOME_STATE} className={css.logo} aria-label={homeLabel} onClick={onHome}>
          <svg viewBox="0 0 32 32" width="34" height="34" aria-hidden="true" focusable="false">
            <path d="M6 26 C 6 12 14 5 27 5 C 27 18 20 26 6 26 Z" fill="var(--grass-400)" />
            <path d="M6 26 C 12 20 17 15 22 10" stroke="var(--grass-700)" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          </svg>
          <span className={css.word}>Poiana</span>
        </Link>
        <PillGroup as="nav" label={navLabel} className={navFrom === 900 ? css.navWide : css.nav} data-og-hide="keep">
          {nav.map((n) => <PillLink key={n.to} to={n.to} icon={n.icon} onClick={onNavigate}>{n.label}</PillLink>)}
        </PillGroup>
      </div>
      <div className={css.tools} data-og-hide="keep">{tools}</div>
    </div>
  );
}
