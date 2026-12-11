import { forwardRef, useImperativeHandle, useRef } from 'react';
import { MartinelArt, MARTINEL_BOX, type MartinelMouth } from './Martinel';
import { TupArt, TUP_BOX, type TupMouth } from './Tup';
import css from './CharacterRenderer.module.css';

export type CharacterId = 'tup' | 'martinel';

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
  className?: string;
}

/** The single boundary through which a mascot is drawn, in the shell and on the stage (doc 12 §C.13). */
export const CharacterRenderer = forwardRef<CharacterHandle, CharacterRendererProps>(function CharacterRenderer(
  { character, size, mouth, facing = 'right', idle = false, className }, ref,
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
  const box = character === 'tup' ? TUP_BOX : MARTINEL_BOX;
  const width = (size * box.width) / box.height;
  return (
    <div ref={root} className={className ? `${css.root} ${className}` : css.root} style={{ width, height: size }}
      data-character={character} data-idle={idle || undefined} aria-hidden="true">
      <div ref={shadow} className={css.shadow} data-part="shadow" />
      <div ref={flip} className={css.flip} style={{ transform: facing === 'left' ? 'scaleX(-1)' : undefined }}>
        <div ref={rig} className={css.rig} data-part="rig">
          <svg ref={svg} viewBox={`0 0 ${box.width} ${box.height}`} width="100%" height="100%" overflow="visible" focusable="false">
            {character === 'tup' ? <TupArt mouth={mouth as TupMouth} /> : <MartinelArt mouth={mouth as MartinelMouth} />}
          </svg>
        </div>
      </div>
    </div>
  );
});
