import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import type { IconName } from '@/ui/icons/Icon';
import { LevelNode } from '@/ui/LevelNode';
import { SegmentedControl } from '@/ui/SegmentedControl';
import glass from '@/ui/scenery/glass.module.css';
import { ChromeButton } from './Hud';
import css from './TeacherBar.module.css';

export type TeacherAction = 'previous' | 'next' | 'replay-instruction' | 'hint' | 'restart' | 'toggle-sound' | 'toggle-voice' | 'toggle-fullscreen' | 'exit';
export interface TeacherBarProps {
  open: boolean; onClose(): void;
  levels: Array<{ id: string; order: number; title: string; completed: boolean; locked?: boolean; sticker?: string }>;
  /** A locked level was tapped: the host speaks its one sentence. */
  onLocked?(): void;
  currentId: string;
  onPickLevel(levelId: string): void;
  onAction(action: TeacherAction): void;
  onSpeed(speed: 'normal' | 'slow'): void;
  canPrevious: boolean; canNext: boolean;
  muted: boolean; voiceEnabled: boolean; speed: 'normal' | 'slow';
  fullscreen: 'on' | 'off' | 'unavailable'; classroom: boolean;
  /** Button size in px (chrome.ts). */
  size?: number;
}

const IDLE_CLOSE_MS = 10_000;

/**
 * The in-game menu for the adult, above the child reach line (D-102): a frosted-glass panel („Pentru profesor”) under the HUD,
 * with the game's levels as a strip of stones (stickers on the done ones) and the actions as glass keys: tools for the
 * adult, so no slab edge (D-105); the hint keeps its sun slab, a toggle that is on is the violet chip. Exit leaves at
 * once, without a question; it closes by itself after 10 s untouched.
 */
export function TeacherBar(p: TeacherBarProps) {
  const { t } = useTranslation('game');
  const panel = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  /** What had focus when the bar opened (the HUD's button, or the page for Escape): focus goes back there on close. */
  const opener = useRef<HTMLElement | null>(null);
  const size = p.size ?? 72;
  const touch = () => { clearTimeout(timer.current); timer.current = setTimeout(p.onClose, IDLE_CLOSE_MS); };
  useEffect(() => {
    if (!p.open) return;
    const active = document.activeElement;
    opener.current = active instanceof HTMLElement && active !== document.body ? active : null;
    const el = panel.current;
    const onKey = (e: KeyboardEvent) => { touch(); if (e.key === 'Escape') { e.stopPropagation(); p.onClose(); } };
    el?.addEventListener('pointerdown', touch);
    el?.addEventListener('keydown', onKey);
    touch();
    const cur = strip.current?.querySelector<HTMLElement>('[aria-current="true"]');
    if (cur) { cur.scrollIntoView?.({ inline: 'center', block: 'nearest' }); cur.focus(); }
    return () => {
      clearTimeout(timer.current); el?.removeEventListener('pointerdown', touch); el?.removeEventListener('keydown', onKey);
      // Closed (Escape, the close key, 10 s untouched, a tap outside): focus returns to the opener if it is still there,
      // unless the closing action moved it on (a level, the exit).
      const back = opener.current;
      opener.current = null;
      const lost = !document.activeElement || document.activeElement === document.body || !document.activeElement.isConnected;
      if (back?.isConnected && lost) back.focus({ preventScroll: true });
    };
  }, [p.open]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!p.open) return null;
  const moveInStrip = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    const bs = [...strip.current!.querySelectorAll<HTMLButtonElement>('button')];
    const n = bs[Math.max(0, Math.min(bs.length - 1, bs.indexOf(e.currentTarget) + d))];
    n?.focus(); n?.scrollIntoView?.({ inline: 'nearest', block: 'nearest' });
  };

  type Key = { key: string; icon: IconName; label: string; action: TeacherAction; pressed?: boolean; tone?: 'sun' };
  const keys: Key[] = [
    { key: 'replay', icon: 'voice', label: t('teacher.replay'), action: 'replay-instruction' },
    { key: 'hint', icon: 'hint', label: t('teacher.hint'), action: 'hint', tone: 'sun' },
    { key: 'restart', icon: 'restart', label: t('teacher.restart'), action: 'restart' },
    { key: 'sound', icon: p.muted ? 'sound-off' : 'sound-on', label: t('teacher.sound'), action: 'toggle-sound', pressed: !p.muted },
    { key: 'voice', icon: 'voice', label: t('teacher.voice'), action: 'toggle-voice', pressed: p.voiceEnabled },
  ];
  if (p.fullscreen !== 'unavailable') {
    const fs: Key = { key: 'fs', icon: p.fullscreen === 'on' ? 'fullscreen-exit' : 'fullscreen', label: t(p.fullscreen === 'on' ? 'teacher.fullscreenExit' : 'teacher.fullscreen'), action: 'toggle-fullscreen' };
    if (p.classroom) keys.unshift(fs); else keys.push(fs);
  }
  const key = (b: Key) => (
    <ChromeButton key={b.key} icon={b.icon} label={b.label} text={b.label} size={size} tone={b.tone} pressed={b.pressed}
      onTap={() => p.onAction(b.action)} data-testid={`teacher-${b.key}`} />
  );

  return (
    <>
      <div className={css.catcher} onPointerDown={p.onClose} aria-hidden="true" />
      <div ref={panel} className={`${css.panel} ${glass.glass}`} role="dialog" aria-label={t('teacher.title')} data-testid="teacher-bar">
        <p className={css.overline} aria-hidden="true">{t('teacher.overline')}</p>
        <div className={css.row}>
          <ChromeButton icon="back" label={t('teacher.previous')} size={size} disabled={!p.canPrevious} onTap={() => p.onAction('previous')} />
          <div ref={strip} className={css.strip} role="group" aria-label={t('teacher.levels')}>
            {/* In classroom mode a locked level is not shown at all (doc 18 §7, doc 22 §3). */}
            {p.levels.filter((l) => !(p.classroom && l.locked)).map((l) => (
              <LevelNode key={l.id} levelId={l.id} order={l.order} title={l.title} size={size} material="glass" current={l.id === p.currentId} sticker={l.sticker}
                state={l.completed ? 'completed' : 'new'} locked={l.locked} onLockedSelect={() => p.onLocked?.()} onKeyDown={moveInStrip}
                onSelect={(id) => { if (id !== p.currentId) p.onPickLevel(id); else p.onClose(); }} />
            ))}
          </div>
          <ChromeButton icon="next" label={t('teacher.next')} size={size} disabled={!p.canNext} onTap={() => p.onAction('next')} />
          <ChromeButton icon="close" label={t('teacher.close')} size={size} onTap={p.onClose} />
        </div>
        <div className={css.grid}>
          {keys.map(key)}
          <div className={css.speed}>
            <SegmentedControl label={t('teacher.speed')} value={p.speed} onChange={p.onSpeed} material="glass"
              options={[{ value: 'normal', label: t('teacher.normal') }, { value: 'slow', label: t('teacher.slow') }]} />
          </div>
          {key({ key: 'exit', icon: 'home', label: t('teacher.exit'), action: 'exit' })}
        </div>
      </div>
    </>
  );
}
