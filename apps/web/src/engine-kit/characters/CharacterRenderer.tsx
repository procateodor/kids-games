import { forwardRef, useEffect, useImperativeHandle, useRef, type CSSProperties } from 'react';
import { MartinelArt, MARTINEL_BOX, type MartinelMouth } from './Martinel';
import { TupArt, TUP_BOX, type TupMouth } from './Tup';
import css from './CharacterRenderer.module.css';

export type CharacterId = 'tup' | 'martinel';

/** Poses of doc 08 §4.2 (Țup) and §4.3 (Martinel). `idle` means only the always-on loops. */
export type TupPose = 'idle' | 'ready' | 'look' | 'oops' | 'cheer' | 'talk';
export type MartinelPose = 'idle' | 'watch' | 'lean' | 'think' | 'whoa' | 'no' | 'peek' | 'oops' | 'clap' | 'cheer' | 'talk';
export type CharacterPose = TupPose | MartinelPose;

export interface CharacterHandle {
  root: HTMLElement | null; flip: HTMLElement | null; rig: HTMLElement | null; shadow: HTMLElement | null;
  part(name: string): SVGGElement | null;
}

export interface CharacterRendererProps {
  character: CharacterId;
  /** Height in px or stage units. */
  size: number;
  mouth?: TupMouth | MartinelMouth;
  facing?: 'left' | 'right';
  /** Blink and breathing loops (doc 08 §4.1). */
  idle?: boolean;
  pose?: CharacterPose;
  /** Eyes' offset in art units, clamped to ±4 × ±3 (`watch`, `peek`). */
  gaze?: { x: number; y: number };
  /** Head rotation in degrees (`lean`, `think`, `look`): positive towards the right. */
  lean?: number;
  /** Classroom speed factor: 1 or 1.6 (doc 08 §9.3). */
  speed?: number;
  className?: string;
}

/** The mouth each pose shows (doc 08 §4.2–§4.3); `talk` alternates in CSS. */
const POSE_MOUTH: Partial<Record<CharacterPose, TupMouth | MartinelMouth>> = {
  oops: 'oh', think: 'oh', peek: 'oh', whoa: 'open', clap: 'open', cheer: 'open', no: 'smile',
};

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

/**
 * Blinks at random intervals of 2.8–6 s, one in five double; Țup's ears twitch every 5–9 s and his nose wiggles
 * after every third blink; Martinel flicks an ear every 6–10 s (doc 08 §4.1). Stops while the tab is hidden.
 */
function useBlink(svg: React.RefObject<SVGSVGElement | null>, character: CharacterId, on: boolean) {
  useEffect(() => {
    if (!on) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    let blinks = 0;
    let earSide = 0;
    const q = (name: string) => svg.current?.querySelector<SVGGElement>(`[data-part="${name}"]`) ?? null;
    const later = (fn: () => void, ms: number) => timers.push(setTimeout(fn, ms));
    const blinkOnce = () => {
      for (const e of ['eye-left', 'eye-right']) q(e)?.animate([{ scale: '1 1' }, { scale: '1 0.08', offset: 0.45 }, { scale: '1 0.08', offset: 0.55 }, { scale: '1 1' }], { duration: 170, easing: 'ease-in-out' });
    };
    const blink = () => {
      if (!document.hidden) {
        blinkOnce();
        if (Math.random() < 0.2) later(blinkOnce, 260);
        if (character === 'tup' && ++blinks % 3 === 0 && document.documentElement.dataset.reducedMotion !== 'true')
          q('nose')?.animate([{ translate: '0 0' }, { translate: '0 -1.5px' }, { translate: '0 0' }], { duration: 100, iterations: 3 });
      }
      later(blink, rnd(2800, 6000));
    };
    const ear = () => {
      if (!document.hidden && document.documentElement.dataset.reducedMotion !== 'true') {   // idle extras are off; blinking stays (doc 08 §9.2)
        const part = q(earSide++ % 2 ? 'ear-right' : 'ear-left');
        const deg = character === 'tup' ? 14 : 8;
        part?.animate([{ rotate: '0deg' }, { rotate: `${deg}deg` }, { rotate: '0deg' }], { duration: character === 'tup' ? 260 : 240, easing: 'ease-out' });
      }
      later(ear, character === 'tup' ? rnd(5000, 9000) : rnd(6000, 10000));
    };
    later(blink, rnd(1200, 3000));
    later(ear, rnd(3000, 6000));
    return () => timers.forEach(clearTimeout);
  }, [svg, character, on]);
}

/** The single boundary through which a mascot is drawn, in the shell and on the stage (doc 12 §C.13). */
export const CharacterRenderer = forwardRef<CharacterHandle, CharacterRendererProps>(function CharacterRenderer(
  { character, size, mouth, facing = 'right', idle = false, pose = 'idle', gaze, lean = 0, speed = 1, className }, ref,
) {
  const root = useRef<HTMLDivElement>(null);
  const flip = useRef<HTMLDivElement>(null);
  const rig = useRef<HTMLDivElement>(null);
  const shadow = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  useImperativeHandle(ref, () => ({
    root: root.current, flip: flip.current, rig: rig.current, shadow: shadow.current,
    part: (name) => svg.current?.querySelector<SVGGElement>(`[data-part="${name}"]`) ?? null,
  }));
  useBlink(svg, character, idle);
  const box = character === 'tup' ? TUP_BOX : MARTINEL_BOX;
  const width = (size * box.width) / box.height;
  const m = POSE_MOUTH[pose] ?? mouth ?? 'smile';
  const vars = {
    '--gx': `${Math.max(-2.5, Math.min(2.5, gaze?.x ?? 0))}px`, '--gy': `${Math.max(-2, Math.min(2, gaze?.y ?? 0))}px`,
    '--lean': `${lean}deg`, '--k': speed, width, height: size,
  } as CSSProperties;
  return (
    <div ref={root} className={className ? `${css.root} ${className}` : css.root} style={vars}
      data-character={character} data-idle={idle || undefined} data-pose={pose} aria-hidden="true">
      <div ref={shadow} className={css.shadow} data-part="shadow" />
      <div ref={flip} className={css.flip} style={{ transform: facing === 'left' ? 'scaleX(-1)' : undefined }}>
        <div ref={rig} className={css.rig} data-part="rig">
          <svg ref={svg} viewBox={`0 0 ${box.width} ${box.height}`} width="100%" height="100%" overflow="visible" focusable="false">
            {character === 'tup' ? <TupArt mouth={m as TupMouth} /> : <MartinelArt mouth={m as MartinelMouth} />}
          </svg>
        </div>
      </div>
    </div>
  );
});
