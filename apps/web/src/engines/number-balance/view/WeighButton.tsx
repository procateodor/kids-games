import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { StageButton } from '@/engine-kit/hud/StageButton';
import { WEIGH } from './geometry';
import css from './Scene.module.css';

/** „Cântărește” (doc 07 §5.1, doc 08 §5.5): held pressed during a weighing; a ready cue once per change. */
export function WeighButton({ weighing, disabled, readyKey, reduced, onWeigh }: { weighing: boolean; disabled: boolean; readyKey: string | null; reduced: boolean; onWeigh(): void }) {
  const { t } = useTranslation('games');
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!readyKey || reduced) return;
    const id = setTimeout(() => ref.current?.animate([{ scale: 1 }, { scale: 1.06 }, { scale: 1 }], { duration: 400, easing: 'ease-in-out' }), 300);
    return () => clearTimeout(id);
  }, [readyKey, reduced]);
  return (
    <StageButton ref={ref} rect={WEIGH} target="primary" variant="success" icon="scale" iconSize={64} ariaLabel={t('bal.weigh')} anchor="weigh"
      pressed={weighing} disabled={disabled} onTap={onWeigh} data-testid="weigh-button" data-el="weigh"
      className={weighing ? css.weighing : undefined} />
  );
}
