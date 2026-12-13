import { lazy, Suspense, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useSettings } from '@/platform/settings/settingsStore';
import { useSession } from '@/platform/session/sessionStore';
import { useDevice } from '@/platform/session/deviceStore';
import { getI18n } from '@/platform/i18n/init';
import { HOME_STATE } from '@/app/home';
import { setClassroomMode } from '@/platform/settings/classroom';
import { Icon } from './icons/Icon';
import { SectionLink, type NavItem } from './SectionLink';
import { PillButton, PillGroup, PillLink, PillSwitch } from './Pill';
import { ThemeSwitch } from './ThemeSwitch';
import { LanguageSwitch } from './LanguageSwitch';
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
 * On every shell route (doc 04 §C.1), the landing's top bar (D-098, D-102; product owner): the logo, the navigation
 * in one glass pill, and every tool a glass pill of the same material (ui/Pill): the theme and language pickers, „Mod
 * clasă” and Settings. Transparent over a screen's sky cap (the logo in `scene-text`), solid `surface-page` with a
 * hairline once the cap has scrolled under it, and on screens without a cap (the pills then read as paper). Targets
 * are the app's child size (`--tap-min`). The theme and language pills show from 1280 px (below, they are in
 * Settings); „Mod clasă” keeps its words from 1440 px and is its board icon below; on phones it lives in Settings,
 * out of a child's reach, and the navigation is a bottom bar. The header's height is written to `--_header-h` on
 * the root, so the cap can slide under it and focus scrolls clear of it.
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
          <PillGroup as="nav" size="lg" label={t('nav.label')} className={css.nav}>
            {items.map((n) => <PillLink key={n.to} to={n.to} icon={n.icon}>{n.label}</PillLink>)}
          </PillGroup>
          <div className={css.tools}>
            <OfflineBadge />
            {SyncStatusBadge && <SyncBadgeSlot />}
            <span className={css.pickers}><ThemeSwitch variant="pill" size="lg" /><LanguageSwitch variant="pill" size="lg" /></span>
            <PillGroup size="lg" label={t('header.classroom')} className={css.classroom}>
              <PillSwitch icon="teacher" label={t('header.classroom')} checked={classroom} onChange={setClassroomMode} className={css.classroomWide} />
              <PillSwitch icon="teacher" label={t('header.classroom')} checked={classroom} onChange={setClassroomMode} compact className={css.classroomCompact} />
            </PillGroup>
            <PillGroup size="lg" label={t('header.settings')}>
              {fs.enabled && (fs.on || classroom) && (
                <PillButton icon={fs.on ? 'fullscreen-exit' : 'fullscreen'} aria-label={t(fs.on ? 'header.fullscreenExit' : 'header.fullscreen')} onClick={fs.toggle} />
              )}
              <PillButton icon="settings" data-testid="header-settings" aria-label={t('header.settings')} onClick={() => setSettingsOpen(true)} />
            </PillGroup>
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
