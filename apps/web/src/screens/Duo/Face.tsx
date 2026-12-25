import { useCallback, useState } from 'react';
import { createPortal } from 'react-dom';
import { Character, characterInfo, type CharacterId, type Expression, type Pose } from '@poiana/ui';
import { CrownPart } from './art';
import { INK, LilyPart } from './lily';
import type { Side } from './match';

export interface PlayerFaceProps {
  who: CharacterId;
  size: number;
  /** Only the head and what is on it, for a key and for the bar; else the whole friend. */
  head?: boolean;
  pose?: Pose;
  expression?: Expression;
  still?: boolean;
  /** Raised to make the friend hop and beam once. */
  react?: number;
  /** Looks to the left. */
  flip?: boolean;
  shadow?: boolean;
  /** On the head, and moving with it: the crown of flowers, or one lily in the colour of a side. */
  wears?: 'crown' | Side;
  className?: string;
}

/** Where a crown sits on each friend's head (the rig's 120 x 120 box): the middle, the height, how wide, how aslant. */
const CROWN: Readonly<Record<CharacterId, readonly [x: number, y: number, scale: number, turn: number]>> = {
  tup: [60, 45, 0.92, 0], martinel: [60, 43, 1.04, 0], ilinca: [64, 40.5, 0.82, 0], oac: [60, 47, 0.9, 0], mimi: [60, 45, 1, 0], nori: [60, 41, 0.86, 0], sori: [60, 47, 0.86, 0],
};

/**
 * A player of „În doi” as the page shows them everywhere: on the pond, in the bar, on the keys and at the picnic. It is
 * the one place where a player is drawn, so that a child's own character can take a friend's place by a change here.
 */
export function PlayerFace({ who, size, head = false, pose = 'idle', expression, still = false, react, flip, shadow = !head, wears, className }: PlayerFaceProps) {
  const [skull, setSkull] = useState<Element | null>(null);
  // the rig's own head, which leans and nods with the pose: what is put in it goes along
  const rig = useCallback((svg: SVGSVGElement | null) => setSkull(svg?.querySelector('[data-part="head"] > g') ?? null), []);
  const [x, y, scale, turn] = CROWN[who];
  return (
    <>
      <Character ref={rig} who={who} size={size} pose={pose} expression={expression} motion={!still} react={react} flip={flip} shadow={shadow} className={className}
        {...(head ? { viewBox: HEAD } : {})} />
      {wears && skull && createPortal((
        <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${scale})`} data-wears={wears}>
          {wears === 'crown' ? <CrownPart /> : <g transform="translate(19 6) rotate(26) scale(.46)"><LilyPart {...INK[wears]} /></g>}
        </g>
      ), skull)}
    </>
  );
}
/** The rig's box round a head with its ears. */
const HEAD = '14 10 92 92';

/** What a player is called. */
export const playerName = (who: CharacterId): string => characterInfo(who).name;
