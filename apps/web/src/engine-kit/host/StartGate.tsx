import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { StageButton } from '../hud/StageButton';

/** Unlocks audio when Play is opened without a prior tap (doc 09 §7, doc 12 §C.12). */
export function StartGate({ onStart }: { onStart(): void }) {
  const { t } = useTranslation('game');
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => { ref.current?.focus(); }, []);
  return (
    <StageButton ref={ref} target="primary" rect={{ x: 660, y: 460, w: 280, h: 160 }} variant="sun" icon="play" iconSize={64}
      label={t('start')} ariaLabel={t('startGame')} onTap={onStart} data-testid="start-gate" style={{ zIndex: 45, flexDirection: 'column', gap: 4, fontSize: 40, borderRadius: 40 }} />
  );
}
