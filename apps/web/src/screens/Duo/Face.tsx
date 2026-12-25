import { useCallback, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Character, characterInfo, type Expression, type Pose } from '@poiana/ui';
import { fitLook } from '@/avatar/dress';
import { nameFor, nameParts, nameText } from '@/avatar/names';
import { useAvatar } from '@/avatar/store';
import { useCloset } from '@/avatar/useCloset';
import { useSettings } from '@/platform/settings/settingsStore';
import { CrownPart, INK, LilyPart } from './lily';
import type { Side } from './match';
import type { Who } from './store';

export interface PlayerFaceProps {
  who: Who;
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
const CROWN: Readonly<Record<Who, readonly [x: number, y: number, scale: number, turn: number]>> = {
  me: [60, 37, 1, 0], tup: [60, 45, 0.92, 0], martinel: [60, 43, 1.04, 0], ilinca: [64, 40.5, 0.82, 0], oac: [60, 47, 0.9, 0], mimi: [60, 45, 1, 0], nori: [60, 41, 0.86, 0], sori: [60, 47, 0.86, 0],
};

/**
 * A player of „În doi” as the page shows them everywhere: on the pond, in the bar, on the keys and at the picnic. It is
 * the one place where a player is drawn, a friend or the child's own character. (The card in the hub shows two friends and
 * draws them itself, so that nothing which knows of the wardrobe comes to the hub.)
 */
export function PlayerFace({ who, size, head = false, pose = 'idle', expression, still = false, react, flip, shadow = !head, wears, className }: PlayerFaceProps) {
  const [skull, setSkull] = useState<Element | null>(null);
  // the rig's own head, which leans and nods with the pose: what is put in it goes along (the last of them: behind it may
  // lie another, the back of a hat or of long hair)
  const rig = useCallback((svg: SVGSVGElement | null) => setSkull([...(svg?.querySelectorAll('[data-part="head"] > g') ?? [])].at(-1) ?? null), []);
  const [x, y, scale, turn] = CROWN[who];
  const drawn = { ref: rig, size, pose, expression, motion: !still, react, shadow, className, ...(head ? { viewBox: HEAD } : {}) };
  return (
    <>
      {who === 'me' ? <Own {...drawn} /> : <Character who={who} flip={flip} {...drawn} />}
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

type Drawn = Pick<PlayerFaceProps, 'size' | 'pose' | 'expression' | 'react' | 'shadow' | 'className'> & { ref(svg: SVGSVGElement | null): void; motion: boolean; viewBox?: string };
/** The child's own character. The page opens once the wardrobe has come (route.tsx), so there is no waiting for it here. */
function Own(props: Drawn) {
  const look = useAvatar((s) => s.look);
  const closet = useCloset(!!look);
  const fitted = useMemo(() => closet && fitLook(look, closet.WARDROBE), [look, closet]);
  return closet && fitted && <closet.Avatar look={fitted} {...props} />;
}

const own = () => { const { name, look } = useAvatar.getState(); return name ?? nameFor(look?.pieces.kind ?? ''); };
/** What a player is called; the child's own character by the first half of its name („Vulpița”), which is short enough to be called out. */
export const playerName = (who: Who): string => (who === 'me' ? nameParts(own(), useSettings.getState().locale).noun : characterInfo(who).name);
/** The whole name, for its key. */
export const wholeName = (who: Who): string => (who === 'me' ? nameText(own(), useSettings.getState().locale) : characterInfo(who).name);
