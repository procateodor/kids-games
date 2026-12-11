import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { LevelNode } from '@/ui/LevelNode';
import { SegmentedControl } from '@/ui/SegmentedControl';
import { StageButton } from './StageButton';
import css from './TeacherBar.module.css';

export type TeacherAction = 'previous' | 'next' | 'replay-instruction' | 'hint' | 'restart' | 'toggle-sound' | 'toggle-voice' | 'toggle-fullscreen' | 'exit';
export interface TeacherBarProps {
  open: boolean; onClose(): void;
  levels: Array<{ id: string; order: number; title: string; completed: boolean; locked?: boolean }>;
  /** A locked level was tapped: the host speaks its one sentence. */
  onLocked?(): void;
  currentId: string;
  onPickLevel(levelId: string): void;
  onAction(action: TeacherAction): void;
  onSpeed(speed: 'normal' | 'slow'): void;
  canPrevious: boolean; canNext: boolean;
  muted: boolean; voiceEnabled: boolean; speed: 'normal' | 'slow';
  fullscreen: 'on' | 'off' | 'unavailable'; classroom: boolean;
}

const COLS = [192, 499, 806, 1113];
const IDLE_CLOSE_MS = 10_000;

/** Everything a teacher needs during play, above the child reach line (every control ends at y ≤ 356). */
export function TeacherBar(p: TeacherBarProps) {
  const { t } = useTranslation('game');
  const panel = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const touch = () => { clearTimeout(timer.current); timer.current = setTimeout(p.onClose, IDLE_CLOSE_MS); };
  useEffect(() => {
    if (!p.open) return;
    const el = panel.current;
    const onKey = (e: KeyboardEvent) => { touch(); if (e.key === 'Escape') { e.stopPropagation(); p.onClose(); } };
    el?.addEventListener('pointerdown', touch);
    el?.addEventListener('keydown', onKey);
    touch();
    const cur = strip.current?.querySelector<HTMLElement>('[aria-current="true"]');
    if (cur) { cur.scrollIntoView?.({ inline: 'center', block: 'nearest' }); cur.focus(); }
    return () => { clearTimeout(timer.current); el?.removeEventListener('pointerdown', touch); el?.removeEventListener('keydown', onKey); };
  }, [p.open]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!p.open) return null;
  const moveInStrip = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    const bs = [...strip.current!.querySelectorAll<HTMLButtonElement>('button')];
    const n = bs[Math.max(0, Math.min(bs.length - 1, bs.indexOf(e.currentTarget) + d))];
    n?.focus(); n?.scrollIntoView?.({ inline: 'nearest', block: 'nearest' });
  };

  const buttons: Array<{ key: string; icon: Parameters<typeof StageButton>[0]['icon']; label: string; action: TeacherAction; pressed?: boolean; variant?: 'sun' }> = [
    { key: 'replay', icon: 'voice', label: t('teacher.replay'), action: 'replay-instruction' },
    { key: 'hint', icon: 'hint', label: t('teacher.hint'), action: 'hint', variant: 'sun' },
    { key: 'restart', icon: 'restart', label: t('teacher.restart'), action: 'restart' },
    { key: 'sound', icon: p.muted ? 'sound-off' : 'sound-on', label: t('teacher.sound'), action: 'toggle-sound', pressed: !p.muted },
    { key: 'voice', icon: 'voice', label: t('teacher.voice'), action: 'toggle-voice', pressed: p.voiceEnabled },
  ];
  const fs = p.fullscreen !== 'unavailable'
    ? { key: 'fs', icon: (p.fullscreen === 'on' ? 'fullscreen-exit' : 'fullscreen') as 'fullscreen', label: t(p.fullscreen === 'on' ? 'teacher.fullscreenExit' : 'teacher.fullscreen'), action: 'toggle-fullscreen' as const }
    : null;
  if (fs) { if (p.classroom) buttons.unshift(fs); else buttons.push(fs); }
  const exit = { key: 'exit', icon: 'home' as const, label: t('teacher.exit'), action: 'exit' as const };
  // Row 2: four buttons; row 3: the rest, with speed as a segmented control in its slot.
  const slots = [...buttons.slice(0, 4), ...buttons.slice(4)];
  const row3 = slots.slice(4);

  return (
    <>
      <div className={css.catcher} onPointerDown={p.onClose} aria-hidden="true" />
      <div ref={panel} className={css.panel} role="dialog" aria-label={t('teacher.title')} data-testid="teacher-bar">
        <StageButton rect={{ x: 16, y: 12, w: 72, h: 72 }} icon="back" ariaLabel={t('teacher.previous')} disabled={!p.canPrevious} onTap={() => p.onAction('previous')} />
        <div ref={strip} className={css.strip} role="group" aria-label={t('teacher.levels')}>
          {/* In classroom mode a locked level is not shown at all (doc 18 §7, doc 22 §3). */}
          {p.levels.filter((l) => !(p.classroom && l.locked)).map((l) => (
            <LevelNode key={l.id} levelId={l.id} order={l.order} title={l.title} size={72} current={l.id === p.currentId}
              state={l.completed ? 'completed' : 'new'} locked={l.locked} onLockedSelect={() => p.onLocked?.()} onKeyDown={moveInStrip} onSelect={(id) => { if (id !== p.currentId) p.onPickLevel(id); else p.onClose(); }} />
          ))}
        </div>
        <StageButton rect={{ x: 1064, y: 12, w: 72, h: 72 }} icon="next" ariaLabel={t('teacher.next')} disabled={!p.canNext} onTap={() => p.onAction('next')} />
        <StageButton rect={{ x: 1160, y: 12, w: 72, h: 72 }} icon="close" ariaLabel={t('teacher.close')} onTap={p.onClose} />
        {slots.slice(0, 4).map((b, i) => (
          <StageButton key={b.key} rect={{ x: COLS[i]! - 176, y: 96, w: 295, h: 72 }} icon={b.icon} iconSize={36} label={b.label}
            variant={b.variant ?? 'quiet'} pressed={b.pressed} onTap={() => p.onAction(b.action)} className={css.cell} data-testid={`teacher-${b.key}`} />
        ))}
        {row3.map((b, i) => (
          <StageButton key={b.key} rect={{ x: COLS[i]! - 176, y: 180, w: 295, h: 72 }} icon={b.icon} iconSize={36} label={b.label}
            pressed={b.pressed} onTap={() => p.onAction(b.action)} className={css.cell} data-testid={`teacher-${b.key}`} />
        ))}
        <div className={css.speed} style={{ left: COLS[row3.length]! - 176, top: 180 }}>
          <SegmentedControl unit="stage" label={t('teacher.speed')} value={p.speed} onChange={p.onSpeed}
            options={[{ value: 'normal', label: t('teacher.normal') }, { value: 'slow', label: t('teacher.slow') }]} />
        </div>
        <StageButton rect={{ x: COLS[3]! - 176, y: 180, w: 295, h: 72 }} icon={exit.icon} iconSize={36} label={exit.label}
          onTap={() => p.onAction('exit')} className={css.cell} data-testid="teacher-exit" />
      </div>
    </>
  );
}
