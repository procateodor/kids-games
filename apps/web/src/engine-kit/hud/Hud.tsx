import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { ProgressDots } from '@/ui/Progress';
import { StageButton } from './StageButton';
import css from './Hud.module.css';

export interface HudProps {
  order: number; title: string; total: number; done: number[];
  minimal: boolean; hintPulse: number; hintPulsing: boolean; muted: boolean; soundAvailable: boolean;
  onExit(): void; onHint(): void; onToggleSound(): void; onRestart(): void; onOpenTeacherBar(): void;
}

/** Teacher-side controls at the top, where children do not reach (doc 04 §5.3, doc 03 §9). */
export function Hud(p: HudProps) {
  const { t } = useTranslation('game');
  const hint = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!p.hintPulse) return;
    hint.current?.animate([{ scale: 1 }, { scale: 1.1 }, { scale: 1 }], { duration: 300 });
  }, [p.hintPulse]);
  return (
    <div className={css.hud} data-testid="hud">
      <StageButton rect={{ x: 24, y: 12, w: 72, h: 72 }} icon="back" ariaLabel={t('hud.exit')} onTap={p.onExit} data-testid="hud-exit" />
      {!p.minimal && (
        <>
          <div className={css.title}>
            <span className={css.pill}>{p.order}. {p.title}</span>
            <ProgressDots total={p.total} done={p.done} current={p.order} unit="stage" label={t('hud.dots', { order: p.order, total: p.total, done: p.done.length })} />
          </div>
          <StageButton ref={hint} rect={{ x: 1264, y: 12, w: 72, h: 72 }} variant="sun" icon="hint" ariaLabel={t('hud.hint')} onTap={p.onHint}
            anchor="hud:hint" className={p.hintPulsing ? css.pulsing : undefined} data-testid="hud-hint" />
          <StageButton rect={{ x: 1352, y: 12, w: 72, h: 72 }} icon={p.muted || !p.soundAvailable ? 'sound-off' : 'sound-on'}
            ariaLabel={!p.soundAvailable ? t('hud.soundUnavailable') : p.muted ? t('hud.soundOn') : t('hud.soundOff')} onTap={p.onToggleSound} data-testid="hud-sound" />
          <StageButton rect={{ x: 1440, y: 12, w: 72, h: 72 }} icon="restart" ariaLabel={t('hud.restart')} onTap={p.onRestart} data-testid="hud-restart" />
          <StageButton rect={{ x: 1528, y: 12, w: 60, h: 72 }} icon="teacher" ariaLabel={t('hud.teacher')} onTap={p.onOpenTeacherBar} data-testid="hud-teacher" />
        </>
      )}
    </div>
  );
}
