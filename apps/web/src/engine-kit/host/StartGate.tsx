import { useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MascotHead, mascotHeadOf } from '@/ui/scenery/MascotHead';
import { audio } from '@/platform/audio/AudioManager';
import { useLocale } from '@/platform/i18n/useLocale';
import { StageButton } from '../hud/StageButton';
import { useStage } from '../stage/StageContext';
import { AnchorLookup } from '../anchors/AnchorLookup';
import glass from '@/ui/scenery/glass.module.css';
import { bestSpot, sceneObstacles, type Box } from './placement';
import css from './GameHost.module.css';

const D = 184;
/** The gate's group (the disc, the friend's head over it, the caption under it) around a disc centre. */
const group = (cx: number, cy: number): Box => ({ x: cx - 120, y: cy - D / 2 - 70, w: 240, h: D + 130 });
// In the control zone (y ≥ 380, doc 05 §7): from the bottom centre outwards, low before high.
const CANDIDATES = [720, 560].flatMap((cy) => [800, 640, 960, 480, 1120, 320, 1280, 180, 1420].map((cx) => group(cx, cy)));
/**
 * The voice notice was dismissed: held in memory, once per page load (sessionStorage stays empty, doc 11 §A.7,
 * e2e/privacy.spec.ts).
 */
let noticeDismissed = false;
/** Tests only: show the notice again. */
export const resetVoiceNotice = () => { noticeDismissed = false; };

/**
 * For the adult, once per page load: nothing on this device can speak the lines (no voice files for the language and no
 * usable system voice), so the captions are all there is and someone should read them aloud.
 */
function VoiceNotice() {
  const { t } = useTranslation('game');
  const { locale } = useLocale();
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (noticeDismissed) return;
    let live = true;
    void audio.voiceAvailable(locale).then((ok) => { if (live) setShow(!ok); });
    return () => { live = false; };
  }, [locale]);
  if (!show) return null;
  const dismiss = () => { noticeDismissed = true; setShow(false); };
  return (
    <div className={`${css.voiceNotice} ${glass.glass} ${glass.plate}`} role="status" data-testid="voice-notice">
      <p className={css.voiceNoticeText}>{t('voiceNotice.text')}</p>
      <button type="button" className={`${css.voiceNoticeButton} ${glass.glass}`} onClick={dismiss}>{t('voiceNotice.dismiss')}</button>
    </div>
  );
}

/**
 * Unlocks audio when Play is opened without a prior tap (doc 09 §7, doc 12 §C.12). Children who cannot read yet see a
 * round sun with a play sign and their friend's face over it (games design P1 #2), placed where it covers nothing the
 * level is about, in the control zone; the word stays as a small caption for the adult.
 */
export function StartGate({ onStart, mascot }: { onStart(): void; mascot?: string }) {
  const { t } = useTranslation('game');
  const stage = useStage();
  const lookup = useContext(AnchorLookup);
  const ref = useRef<HTMLButtonElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState<Box>(CANDIDATES[0]!);
  useLayoutEffect(() => {
    ref.current?.focus();
    setAt(bestSpot(CANDIDATES, sceneObstacles(stage, lookup, layer.current), { x: 24, y: 310, w: 1552, h: 590 }));
  }, [stage, lookup]);
  const cx = at.x + 120;
  const cy = at.y + 70 + D / 2;
  return (
    <div ref={layer} className={css.gate} style={{ '--_gx': `${cx}px`, '--_gy': `${cy}px` } as React.CSSProperties}>
      <span className={css.gateHead} style={{ left: cx - 56, top: cy - D / 2 - 78 }} aria-hidden="true">
        <MascotHead who={mascotHeadOf(mascot)} size={112} />
      </span>
      <StageButton ref={ref} target="primary" rect={{ x: cx - D / 2, y: cy - D / 2, w: D, h: D }} variant="sun" icon="play" iconSize={88}
        ariaLabel={t('startGame')} onTap={onStart} data-testid="start-gate" className={css.gateDisc} />
      <span className={`${css.gateCaption} ${glass.glass}`} style={{ left: cx - 120, top: cy + D / 2 + 18 }} aria-hidden="true">{t('start')}</span>
      <VoiceNotice />
    </div>
  );
}
