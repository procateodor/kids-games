import { lazy, Suspense, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useSettings } from '@/platform/settings/settingsStore';
import { useSession } from '@/platform/session/sessionStore';
import { useDevice } from '@/platform/session/deviceStore';
import { getI18n } from '@/platform/i18n/init';
import { HOME_STATE } from '@/app/home';
import { ClassroomSwitch } from './ClassroomSwitch';
import { IconButton } from './Button';
import { Icon } from './icons/Icon';
import { NavPill, SectionLink, type NavItem } from './NavPill';
import { useFullscreenState } from './useFullscreenState';
import { OfflineBadge } from './OfflineBadge';
import { useCap } from './scenery/capStore';
import css from './AppHeader.module.css';

const SettingsSheet = lazy(() => import('./SettingsSheet'));
/** Platform build only (doc 15 §3): the sync badge and its words come with the `account` catalogue. */
const SyncStatusBadge = import.meta.env.VITE_PLATFORM === 'on'
  ? lazy(async () => { await getI18n().loadNamespaces('account'); return import('./SyncStatusBadge'); })
  : null;
function SyncBadgeSlot() {
  const adult = useSession((s) => !!s.profile);
  const paired = useDevice((s) => !!s.device);
  const signedIn = adult || paired;
  const synced = useSettings((s) => s.activeClassId !== 'local' && !s.classroomMode);
  return signedIn && synced && SyncStatusBadge ? <Suspense fallback={null}><SyncStatusBadge /></Suspense> : null;
}

const NAV = [
  // With the trailing slash: GitHub Pages serves `/jocuri/` as is and redirects `/jocuri` (D-101).
  { to: '/jocuri/', key: 'games', icon: 'play' },
  { to: '/album/', key: 'album', icon: 'sticker' },
  { to: '/progres/', key: 'progress', icon: 'star' },
] as const;

/**
 * On every shell route (doc 04 §C.1), in the landing's language (D-102): transparent over a screen's sky cap (the logo
 * in `scene-text`, the navigation in one glass pill, glass tools), solid `surface-page` with a hairline once the cap
 * has scrolled under it, and on screens without a cap. Right: the offline badge, „Mod clasă” (a labelled glass switch
 * from 900 px, compact from 600 px; on phones it lives in Settings, out of a child's reach), fullscreen when relevant,
 * and Settings (the language moved there). Phones: the navigation is a bottom bar. The header's height is written to
 * `--_header-h` on the root, so the cap can slide under it and focus scrolls clear of it.
 */
export function AppHeader() {
  const { t } = useTranslation('shell');
  // `?diag=1` opens Settings with the diagnostics panel (doc 11 §D.4).
  const [settingsOpen, setSettingsOpen] = useState(() => typeof location !== 'undefined' && new URLSearchParams(location.search).get('diag') === '1');
  const classroom = useSettings((s) => s.classroomMode);
  const fs = useFullscreenState();
  const cap = useCap();
  const over = cap.present && cap.over;
  const ref = useRef<HTMLElement>(null);
  const items: NavItem[] = NAV.map((n) => ({ to: n.to, icon: n.icon, label: t(`nav.${n.key}`) }));

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const root = document.documentElement;
    const write = () => root.style.setProperty('--_header-h', `${Math.round(el.getBoundingClientRect().height)}px`);
    write();
    root.dataset.tabbar = '';
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(write);
    ro?.observe(el);
    return () => { ro?.disconnect(); root.style.removeProperty('--_header-h'); delete root.dataset.tabbar; };
  }, []);

  return (
    <>
      <header ref={ref} className={css.header} data-over={over || undefined} data-on-scene={over ? '' : undefined}>
        <div className={css.inner}>
          {/* the logo opens the landing, also for a returning visitor (HOME_STATE; product owner) */}
          <Link to="/" state={HOME_STATE} className={css.brand} aria-label={t('nav.home')}>
            <svg viewBox="0 0 32 32" width="34" height="34" aria-hidden="true" focusable="false">
              <path d="M6 26 C 6 12 14 5 27 5 C 27 18 20 26 6 26 Z" fill="var(--grass-400)" />
              <path d="M6 26 C 12 20 17 15 22 10" stroke="var(--grass-700)" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            </svg>
            <span>Poiana</span>
          </Link>
          <NavPill items={items} label={t('nav.label')} className={css.nav} />
          <div className={css.tools}>
            <OfflineBadge />
            {SyncStatusBadge && <SyncBadgeSlot />}
            <span className={css.wide}><ClassroomSwitch variant="glass" /></span>
            <span className={css.mid}><ClassroomSwitch variant="glass" compact /></span>
            {fs.enabled && (fs.on || classroom) && (
              <IconButton variant="glass" icon={fs.on ? 'fullscreen-exit' : 'fullscreen'} aria-label={t(fs.on ? 'header.fullscreenExit' : 'header.fullscreen')} onClick={fs.toggle} />
            )}
            <IconButton variant="glass" icon="settings" data-testid="header-settings" aria-label={t('header.settings')} onClick={() => setSettingsOpen(true)} />
          </div>
        </div>
      </header>
      <nav aria-label={t('nav.label')} className={css.bottom}>
        {items.map((n) => (
          <SectionLink key={n.to} to={n.to} className={css.tab}><Icon name={n.icon} size={22} /><span>{n.label}</span></SectionLink>
        ))}
      </nav>
      {settingsOpen && <Suspense fallback={null}><SettingsSheet open onClose={() => setSettingsOpen(false)} /></Suspense>}
    </>
  );
}
