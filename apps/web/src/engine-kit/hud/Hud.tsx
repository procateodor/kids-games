import { forwardRef, useEffect, useRef, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import clsx from 'clsx';
import { Icon, type IconName } from '@/ui/icons/Icon';
import { MascotHead, mascotHeadOf } from '@/ui/scenery/MascotHead';
import { useTap } from '../input/useTap';
import { useAnchor } from '../anchors/AnchorRegistry';
import glass from '@/ui/scenery/glass.module.css';
import css from './Hud.module.css';

export interface ChromeButtonProps {
  icon: IconName; label: string; size: number;
  /**
   * The material by the button's job (D-105): `glass`, a frosted tool over the scene (the HUD, the teacher bar's keys and
   * navigation); `sun`, the hint, a child's action and the HUD's only colour, ui/Button's sun slab. A toggle that is on
   * (`pressed`) is the violet chip.
   */
  tone?: 'glass' | 'sun';
  text?: ReactNode; pressed?: boolean; disabled?: boolean; anchor?: string; className?: string;
  onTap(): void; 'data-testid'?: string;
}

/** A button of the in-game chrome, in screen pixels; taps follow the kit's pointer policy (doc 05 §8.2). */
export const ChromeButton = forwardRef<HTMLButtonElement, ChromeButtonProps>(function ChromeButton(
  { icon, label, size, tone = 'glass', text, pressed, disabled, anchor, className, onTap, ...rest }, ref,
) {
  const tap = useTap(onTap, { disabled });
  const anchorRef = useAnchor(anchor);
  return (
    <button type="button" ref={(el) => { anchorRef(el); if (typeof ref === 'function') ref(el); else if (ref) ref.current = el; }}
      className={clsx(css.btn, tone === 'glass' ? glass.glass : css.sun, text != null && css.wide, className)} aria-label={text != null ? undefined : label}
      aria-pressed={pressed} aria-disabled={disabled || undefined} data-testid={rest['data-testid']} data-target="teacher" {...tap}>
      <Icon name={icon} size={Math.round(size * (text != null ? 0.42 : 0.46))} />
      {text != null && <span>{text}</span>}
    </button>
  );
});

/** One stop of the level trail (D-119): a level of the game, its stars and its stretch (band). */
export interface TrailStop { order: number; completed: boolean; stars?: 0 | 1 | 2 | 3; band?: number; bandEnd?: boolean }

export interface HudProps {
  order: number; title: string; total: number; done: number[];
  /** The game's levels for the trail; without it, stones from `total` and `done`. */
  path?: TrailStop[];
  minimal: boolean; hintPulse: number; hintPulsing: boolean; muted: boolean; soundAvailable: boolean;
  onExit(): void; onHint(): void; onToggleSound(): void; onRestart(): void; onOpenTeacherBar(): void;
  /** Button size in px (chrome.ts). */
  size?: number;
  /** The game's mascot: its head stands on the current stone. */
  mascot?: string;
}

/**
 * Teacher-side controls at the top, where children do not reach (doc 04 §5.3, doc 03 §9), in the landing's glass
 * (D-102): home on the left; hint (a sun disc), sound, restart and, past a divider, the teacher bar on the right; the
 * level's title in a glass pill over its stepping stones, the friend's head on the current one.
 */
export function Hud(p: HudProps) {
  const { t } = useTranslation('game');
  const hint = useRef<HTMLButtonElement>(null);
  const size = p.size ?? 72;
  useEffect(() => {
    if (!p.hintPulse || document.documentElement.dataset.reducedMotion === 'true') return;
    hint.current?.animate?.([{ scale: 1 }, { scale: 1.1 }, { scale: 1 }], { duration: 300 });
  }, [p.hintPulse]);
  const who = mascotHeadOf(p.mascot);
  const stops: TrailStop[] = p.path?.length ? p.path : Array.from({ length: p.total }, (_, i) => ({ order: i + 1, completed: p.done.includes(i + 1) }));
  const here = stops.find((s) => s.order === p.order);
  // the trail shows the stretch the child is on (a game has up to ~24 levels: all of them would not fit a phone),
  // ending in its chest; the stars are the whole game's
  const shown = here?.band === undefined ? stops : stops.filter((s) => s.band === here.band);
  const stars = stops.reduce((n, s) => n + (s.stars ?? 0), 0);
  const stretchDone = shown.every((s) => s.completed || s.order === p.order);
  return (
    <div className={css.hud} data-testid="hud">
      <div className={css.left}>
        <ChromeButton icon="back" label={t('hud.exit')} size={size} onTap={p.onExit} data-testid="hud-exit" />
      </div>
      {!p.minimal && (
        <>
          <div className={css.centre}>
            <span className={clsx(css.pill, glass.glass)}>{p.order}. {p.title}</span>
            <span className={css.stones} data-hud-stones="">
              <span className={css.trail} role="img" aria-label={t('hud.trail', { order: p.order, total: stops.length, done: stops.filter((s) => s.completed).length, stars })}>
                {shown.map((s) => {
                  const current = s.order === p.order;
                  return (
                    <span key={s.order} className={css.stop} data-state={current ? 'current' : s.completed ? 'done' : 'rest'}
                      data-stars={s.completed && s.stars ? s.stars : undefined} data-chest={s.bandEnd && !current ? (stretchDone ? 'open' : 'shut') : undefined}>
                      {current ? <span className={css.token}><MascotHead who={who} size={30} /></span>
                        : s.bandEnd ? <Icon name="chest" size={16} />
                        : s.completed && s.stars === 3 ? <Icon name="star-solid" size={12} /> : null}
                    </span>
                  );
                })}
              </span>
              {stars > 0 && <span className={clsx(css.starCount, glass.glass)} aria-hidden="true"><Icon name="star-solid" size={16} />{stars}</span>}
            </span>
          </div>
          <div className={css.right}>
            <ChromeButton ref={hint} icon="hint" tone="sun" label={t('hud.hint')} size={size} onTap={p.onHint} anchor="hud:hint"
              className={p.hintPulsing ? css.pulsing : undefined} data-testid="hud-hint" />
            <ChromeButton icon={p.muted || !p.soundAvailable ? 'sound-off' : 'sound-on'} size={size}
              label={!p.soundAvailable ? t('hud.soundUnavailable') : p.muted ? t('hud.soundOn') : t('hud.soundOff')} onTap={p.onToggleSound} data-testid="hud-sound" />
            <ChromeButton icon="restart" label={t('hud.restart')} size={size} onTap={p.onRestart} data-testid="hud-restart" />
            <span className={css.divider} aria-hidden="true" />
            <ChromeButton icon="teacher" label={t('hud.teacher')} size={size} onTap={p.onOpenTeacherBar} data-testid="hud-teacher" />
          </div>
        </>
      )}
    </div>
  );
}
