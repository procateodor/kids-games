import { useEffect, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router';
import clsx from 'clsx';
import glass from '@/ui/scenery/glass.module.css';
import { CharacterRenderer } from '../characters/CharacterRenderer';
import { Icon } from '@/ui/icons/Icon';
import hud from '../hud/Hud.module.css';
import css from './RotatePrompt.module.css';

const Q = '(orientation: portrait) and (max-width: 599px)';
const sub = (cb: () => void) => { const m = window.matchMedia?.(Q); m?.addEventListener?.('change', cb); return () => m?.removeEventListener?.('change', cb); };
const v = (n: string) => `var(${n})`;
/** Friends drawn wider than tall (the caterpillar) are drawn smaller here, so the phone never sits on their head. */
const WIDE = new Set(['ilinca']);

/**
 * Phone held in portrait on the Play route (doc 04 §5.4), as a small painted scene (D-102, games design „Mobile”):
 * the glade, the friend tilting its head at a phone that turns on its side. Reduced motion shows the phone already
 * turned. In an installed app or in fullscreen it also asks the browser to lock landscape (refusals are ignored).
 * It is never a dead end: the HUD's exit button stays in its corner (to the game's page unless `onExit` says otherwise).
 */
export function RotatePrompt({ mascot = 'tup', onExit }: { mascot?: string; onExit?(): void }) {
  const { t } = useTranslation(['shell', 'game']);
  const navigate = useNavigate();
  const { gameId } = useParams();
  const exit = onExit ?? (() => navigate(gameId ? `/jocuri/${gameId}/` : '/jocuri/'));
  const portrait = useSyncExternalStore(sub, () => !!window.matchMedia?.(Q).matches, () => false);
  useEffect(() => {
    if (!portrait) return;
    const standalone = !!document.fullscreenElement || !!window.matchMedia?.('(display-mode: standalone)').matches;
    const o = screen.orientation as (ScreenOrientation & { lock?(kind: string): Promise<void> }) | undefined;
    if (standalone) o?.lock?.('landscape').catch(() => {});
  }, [portrait]);
  if (!portrait) return null;
  return (
    <div className={css.prompt} role="alert" data-on-scene="">
      <div className={css.exit} style={{ '--_B': '56px' } as React.CSSProperties}>
        {/* a plain button: the prompt is outside the stage, where the kit's tap policy (useTap) has no stage to measure */}
        <button type="button" className={clsx(hud.btn, glass.glass)} aria-label={t('game:hud.exit')} onClick={exit} data-testid="rotate-exit">
          <Icon name="back" size={26} />
        </button>
      </div>
      <div className={clsx(css.plate, glass.glass, glass.plate)}>
        <h1 className={css.title}>{t('rotate.title')}</h1>
        <p className={css.body}>{t('rotate.body')}</p>
      </div>
      <svg className={css.hills} viewBox="0 0 400 160" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 60 C 80 20 160 30 240 52 C 300 68 350 40 400 44 V160 H0 Z" fill="var(--scene-hill-far)" />
        <path d="M0 96 C 90 70 200 74 280 90 C 330 100 370 88 400 84 V160 H0 Z" fill="var(--scene-hill-near)" />
        <path d="M0 96 C 90 70 200 74 280 90 C 330 100 370 88 400 84" fill="none" stroke="var(--highlight)" strokeWidth="3" />
      </svg>
      {[['8%', '34%', 92], ['62%', '24%', 120]].map(([l, t, w]) => (
        <svg key={l} className={css.cloud} style={{ left: l, top: t, width: w }} viewBox="0 0 120 50" aria-hidden="true">
          <path d="M14 46 C 2 46 2 30 14 30 C 14 18 30 14 38 22 C 42 8 64 4 72 18 C 80 10 98 14 98 28 C 112 26 118 46 104 46 Z" fill={v('--white')} />
        </svg>
      ))}
      <div className={css.scene} aria-hidden="true">
        <span className={css.friend}><CharacterRenderer character={mascot} size={WIDE.has(mascot) ? 160 : 230} idle /></span>
        <svg className={css.phone} viewBox="-40 -70 80 140">
          <rect x="-34" y="-62" width="68" height="124" rx="12" fill={v('--ink-900')} />
          <rect x="-28" y="-52" width="56" height="104" rx="5" fill={v('--sky-200')} />
          <path d="M-28 20 C -14 10 0 12 14 18 C 20 21 24 20 28 18 V47 Q28 52 23 52 H-23 Q-28 52 -28 47 Z" fill={v('--grass-400')} />
          <circle cx="12" cy="-24" r="8" fill={v('--sun-400')} />
          <rect x="-8" y="-58" width="16" height="3" rx="1.5" fill={v('--ink-700')} />
        </svg>
        <svg className={css.arrow} viewBox="0 0 60 60">
          <path d="M12 40 A 22 22 0 0 1 40 12" fill="none" stroke={v('--white')} strokeWidth="6" strokeLinecap="round" />
          <path d="M34 4 L46 12 L34 22" fill="none" stroke={v('--white')} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    </div>
  );
}
