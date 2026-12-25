import type { ReactNode } from 'react';
import { POSE_DEFS, Rigged, type CharacterSpec, type Pose } from '@poiana/ui';
import { DRAWN, dyesOf } from './catalog';
import { at, l, p, type Dress, type Tones } from './catalog/draw';
import { EYE_AT, EyesOf, MouthOf } from './catalog/faces';
import { HEAD, TORSO } from './catalog/kinds';
import type { DrawerId, Look, TintId } from './types';

/*
 * A look turned into a character of the cast's rig (`CharacterSpec`, packages/ui): where each piece lies and what covers
 * what. Every layer of a piece is a group with `data-piece` and no transform of its own, so the page can move it (a hat
 * that drops on) without touching the drawing.
 */

type Drawn = typeof DRAWN;
type Of<D extends DrawerId> = Drawn[D][number];
const find = <D extends DrawerId>(drawer: D, look: Look): Of<D> | undefined => (DRAWN[drawer] as readonly Of<D>[]).find((x) => x.id === look.pieces[drawer]);

/** The colours of a look. */
export function dressOf(look: Look, live = false): Dress {
  const tone = (tint: TintId): Tones => {
    const dyes = dyesOf(tint, look);
    return dyes.find((d) => d.id === look.tints[tint]) ?? dyes[0]!;
  };
  return { look, live, body: tone('body'), hair: tone('hair'), hat: tone('hat'), clothes: tone('clothes'), back: tone('back') };
}

/** The layer of a piece. */
const layer = (piece: DrawerId, node: ReactNode) => node && <g data-piece={piece}>{node}</g>;

/** The arm: from the shoulder down to a soft round hand, 15 long. */
const ARM = 15;
const limb = (x: number, y: number, len: number, top: number, tip: number) => (
  `M${x - top} ${y}L${x - tip} ${y + len}a${tip} ${tip} 0 0 0 ${tip * 2} 0L${x + top} ${y}a${top} ${top} 0 0 0 ${-top * 2} 0Z`
);

export function specOf(look: Look, pose: Pose = 'idle'): CharacterSpec {
  const kind = find('kind', look) ?? DRAWN.kind[0]!;
  const marks = find('marks', look);
  const eyes = find('eyes', look) ?? DRAWN.eyes[0]!;
  const mouth = find('mouth', look) ?? DRAWN.mouth[0]!;
  const hair = find('hair', look);
  const hat = find('hat', look);
  const glasses = find('glasses', look);
  const clothes = find('clothes', look);
  const back = find('back', look);
  const hand = find('hand', look);
  const pal = find('pal', look);
  const still = dressOf(look);
  const { body } = still;
  const sleeve = clothes?.sleeve?.(still);

  const ear = kind.ear;
  const earNode = ear?.art(still);
  const mirrored = <g transform="matrix(-1 0 0 1 120 0)">{earNode}</g>;
  // the item stands upright at rest, and leans away from the head when the arm goes up
  const armAt = POSE_DEFS[pose].parts.armL?.base?.rotate ?? 26;
  const wrist = { base: { rotate: (hand?.hang ? 0 : armAt > 90 ? -30 : -8) - armAt } };

  return {
    id: 'eu',
    name: '',
    blurb: '',
    colors: { body: body.c, shade: clothes?.foot?.(still) ?? body.d },
    back: {
      pivot: [60, 78],
      node: (live) => <>{layer('back', back?.art({ ...still, live }))}{kind.tail?.({ ...still, live })}</>,
    },
    headBack: (live) => <>{layer('hat', hat?.back?.({ ...still, live }))}{layer('hair', hair?.back?.(still))}</>,
    body: (live) => <>{p(TORSO, body.c)}{kind.belly?.(still)}{layer('clothes', clothes?.art({ ...still, live }))}{layer('back', back?.front?.(still))}</>,
    ears: ear && hat?.ears !== 'tuck' ? { l: { pivot: ear.at, node: earNode }, r: { pivot: [120 - ear.at[0], ear.at[1]], node: mirrored } } : undefined,
    head: { pivot: [60, 82], node: <>{HEAD(still)}{kind.face(still)}{layer('marks', marks?.art(still))}</> },
    accessory: (live) => (
      <>
        {layer('hair', hair && <>{!hat && hair.top?.(still)}{hair.front?.(still)}</>)}
        {layer('glasses', glasses?.art(still))}
        {layer('hat', hat?.art({ ...still, live }))}
        {hat?.ears === 'over' && earNode}{hat?.ears === 'over' && mirrored}
        {kind.horn?.(still)}
      </>
    ),
    beside: (live) => layer('pal', pal && at(pal.place === 'air' ? 103 : 104, pal.place === 'air' ? 34 : 107, pal.art({ ...still, live }))),
    eyes: { l: EYE_AT[0], r: EYE_AT[1], size: 3.200, style: 'dot', draw: (expression, to, live) => <EyesOf art={eyes} expression={expression} look={to} live={live} /> },
    mouth: { x: 60, y: 68, w: 8, draw: (expression, says) => <MouthOf art={mouth} expression={expression} mouth={says} /> },
    cheeks: { l: [40.500, 66.500], r: [79.500, 66.500], r0: 4.200, color: kind.cheeks, opacity: 0.450 },
    arms: {
      l: [44, 81], r: [76, 81], len: ARM, w: 9,
      draw: (side, [x, y], live) => (
        <>
          {side === 'l' && layer('hand', hand && <Rigged at={[x, y + ARM]} p={wrist} animated={live}>{at(x, y + ARM, hand.art({ ...still, live }))}</Rigged>)}
          {p(limb(x, y, ARM, 3.800, 5.200), body.d)}
          {layer('clothes', sleeve && <>{p(limb(x, y, sleeve.long ? 11 : 6, 4.400, 5.400), sleeve.c)}{sleeve.cuff && l(`M${x - 4.300} ${y + (sleeve.long ? 13 : 8)}h8.600`, sleeve.cuff, 3)}</>)}
        </>
      ),
    },
    feet: { l: [50, 106], r: [70, 106], rx: 8.500, ry: 3.800 },
    fxAnchor: [97, 26],
  };
}
