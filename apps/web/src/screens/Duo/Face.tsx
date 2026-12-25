import { useCallback, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Character, characterInfo, type CharacterId, type Expression, type Pose } from '@poiana/ui';
import { fitLook } from '@/avatar/dress';
import { nameFor, nameParts, nameText } from '@/avatar/names';
import type { Look } from '@/avatar/types';
import { useCloset } from '@/avatar/useCloset';
import { useSettings } from '@/platform/settings/settingsStore';
import { CrownPart, INK, LilyPart } from './lily';
import { useKids, kidOf, type Child } from './kids';
import { across, type Side } from './match';
import type { Faces, Who } from './store';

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
const CROWN: Readonly<Record<CharacterId, readonly [x: number, y: number, scale: number, turn: number]>> = {
  tup: [60, 45, 0.92, 0], martinel: [60, 43, 1.04, 0], ilinca: [64, 40.5, 0.82, 0], oac: [60, 47, 0.9, 0], mimi: [60, 45, 1, 0], nori: [60, 41, 0.86, 0], sori: [60, 47, 0.86, 0],
};
/** And on a child's own character, whatever it wears. */
const OWN_CROWN = [60, 37, 1, 0] as const;

/**
 * A player of „În doi” as the page shows them everywhere: on the pond, in the bar, on the keys and at the picnic. It is
 * the one place where a player is drawn, a friend or a child's own character. (The card in the hub shows two friends and
 * draws them itself, so that nothing which knows of the wardrobe comes to the hub.)
 */
export function PlayerFace({ who, size, head = false, pose = 'idle', expression, still = false, react, flip, shadow = !head, wears, className }: PlayerFaceProps) {
  const [skull, setSkull] = useState<Element | null>(null);
  // the rig's own head, which leans and nods with the pose: what is put in it goes along (the last of them: behind it may
  // lie another, the back of a hat or of long hair)
  const rig = useCallback((svg: SVGSVGElement | null) => setSkull([...(svg?.querySelectorAll('[data-part="head"] > g') ?? [])].at(-1) ?? null), []);
  const look = useKids(({ kids }) => kids.find((k) => k.who === who && k.who !== k.face)?.look);
  const [x, y, scale, turn] = who in CROWN ? CROWN[who as CharacterId] : OWN_CROWN;
  const drawn = { ref: rig, size, pose, expression, flip, motion: !still, react, shadow, className, ...(head ? { viewBox: HEAD } : {}) };
  return (
    <>
      {who in CROWN ? <Character who={who as CharacterId} {...drawn} /> : look && <Own look={look} {...drawn} />}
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

type Drawn = Pick<PlayerFaceProps, 'size' | 'pose' | 'expression' | 'flip' | 'react' | 'shadow' | 'className'> & { ref(svg: SVGSVGElement | null): void; motion: boolean; viewBox?: string };
/** A child's own character. The page opens once the wardrobe has come (route.tsx), so there is no waiting for it here. */
function Own({ look, ...props }: Drawn & { look: Look }) {
  const closet = useCloset();
  const fitted = useMemo(() => closet && fitLook(look, closet.WARDROBE), [look, closet]);
  return closet && fitted && <closet.Avatar look={fitted} {...props} />;
}

/** The names of a character, whole and by its first half („Vulpița”), which is short enough to be called out; a friend has one name. */
function namesOf(who: Who): { whole: string; short: string; friend: string } {
  const kid = kidOf(who);
  if (who in CROWN || !kid) { const { name } = characterInfo(who in CROWN ? (who as CharacterId) : 'tup'); return { whole: name, short: name, friend: name }; }
  const name = nameOf(kid);
  const { locale } = useSettings.getState();
  return { whole: nameText(name, locale), short: nameParts(name, locale).noun, friend: characterInfo(kid.face).name };
}
const nameOf = ({ name, look }: Child) => name ?? nameFor(look?.pieces.kind ?? '');

export const playerName = (who: Who): string => namesOf(who).short;
/** What a player is called in a match: two foxes by their whole names, and two who share that as well by the friends chosen for them. */
export function nameIn(faces: Faces, side: Side): string {
  const mine = namesOf(faces[side]);
  const theirs = namesOf(faces[across(side)]);
  return mine.short !== theirs.short ? mine.short : mine.whole !== theirs.whole ? mine.whole : mine.friend;
}
/** The whole name, for its key; of two alike, each with their friend's too, as on „Cine se joacă?”. */
export function wholeName(who: Who): string {
  const { whole, friend } = namesOf(who);
  return whole !== friend && useKids.getState().kids.some((k) => k.who !== who && namesOf(k.who).whole === whole) ? `${whole} (${friend})` : whole;
}
