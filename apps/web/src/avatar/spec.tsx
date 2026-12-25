import type { ReactNode } from 'react';
import { POSE_DEFS, Rigged, type CharacterSpec, type Pose, type Pt } from '@poiana/ui';
import { DRAWN, dyesOf } from './catalog';
import { at, b, both, e, l, o, p, type Art, type Dress, type Tones } from './catalog/draw';
import { UNDER } from './catalog/clothes';
import { EYE_AT, EyesOf, MouthOf } from './catalog/faces';
import { TORSO } from './catalog/kinds';
import { CHILD, clothed } from './dress';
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

/** The arm: from the shoulder down to a soft round hand of 5, 15 long; the rig hangs the left one here, at this turn. */
const ARM = 15;
const GRIP = 5.2;
const SHOULDER: Pt = [42, 81];
const HAND: Pt = [42, 81 + ARM];
const DOWN = { rotate: 26 };
const limb = (x: number, y: number, len: number, top: number, tip: number) => (
  `M${x - top} ${y}L${x - tip} ${y + len}a${tip} ${tip} 0 0 0 ${tip * 2} 0L${x + top} ${y}a${top} ${top} 0 0 0 ${-top * 2} 0Z`
);

/** The head most kinds have. */
const softBox: Art = ({ body }) => b(32, 30, 56, 48, 24, body.c);

export function specOf(look: Look, pose: Pose = 'idle'): CharacterSpec {
  const kind = find('kind', look) ?? DRAWN.kind[0]!;
  const marks = find('marks', look);
  const eyes = find('eyes', look) ?? DRAWN.eyes[0]!;
  const mouth = find('mouth', look) ?? DRAWN.mouth[0]!;
  const hair = find('hair', look);
  const hat = find('hat', look);
  const glasses = find('glasses', look);
  const clothes = find('clothes', clothed(look, (id) => DRAWN.clothes.some((c) => c.id === id)));
  const back = find('back', look);
  const hand = find('hand', look);
  const pal = find('pal', look);
  const still = dressOf(look);
  const { body } = still;
  const paw = kind.paw?.(still) ?? body.d;
  const under = clothes?.over && kind.id === CHILD ? UNDER : undefined;
  const sleeve = (under ?? clothes)?.sleeve?.(still);

  // the ears, behind the head; a helmet covers them
  const { ear } = kind;
  const ears = ear && hat?.ears !== 'tuck' ? {
    l: { pivot: ear.at, node: ear.art(still) },
    r: { pivot: [120 - ear.at[0], ear.at[1]] as const, node: <g transform="matrix(-1 0 0 1 120 0)">{ear.art(still)}</g> },
  } : undefined;
  // the item leans away from the head, more when the arm goes up; it lies before the head and the ears and turns with the arm
  const armL = POSE_DEFS[pose].parts.armL;
  const armAt = armL?.base?.rotate ?? DOWN.rotate;
  const wrist = { base: { rotate: (hand?.hang ? 0 : armAt > 90 ? -30 : -14) - armAt } };

  return {
    id: 'eu',
    name: '',
    blurb: '',
    colors: { body: body.c, shade: (under ?? clothes)?.foot?.(still) ?? paw },
    back: {
      pivot: [60, 78],
      node: (live) => <>{layer('back', back?.art({ ...still, live }))}{kind.tail?.({ ...still, live })}</>,
    },
    headBack: (live) => (
      <>
        {layer('hat', hat?.back?.({ ...still, live }))}
        {kind.ruff?.(still)}
        {hair ? layer('hair', <>{hair.back?.(still)}{!hat && hair.top?.(still)}</>) : kind.mane?.back?.(still)}
      </>
    ),
    body: (live) => <>{p(TORSO, body.c)}{kind.belly?.(still)}{layer('marks', marks?.body?.(still))}{layer('clothes', clothes && <>{under?.art(still)}{clothes.art({ ...still, live })}</>)}{layer('back', back?.front?.(still))}</>,
    ears,
    head: { pivot: [60, 82], node: <>{(kind.head ?? softBox)(still)}{kind.face(still)}<g opacity={0.45}>{both(e(40.5, 66.5, 4.2, 2.6, kind.cheeks))}</g>{layer('marks', marks?.art(still))}{layer('glasses', glasses?.lens?.(still))}</> },
    accessory: (live) => (
      <>
        {hair ? layer('hair', hair.front?.(still)) : kind.mane?.front?.(still)}
        {layer('glasses', glasses?.art(still))}
        {layer('hat', hat?.art({ ...still, live }))}
        {kind.horn?.(still)}
      </>
    ),
    front: (live) => (
      <>
        {pal?.place === 'shoulder' && layer('pal', at(91, 79, pal.art({ ...still, live })))}
        {hand && (
          <Rigged at={SHOULDER} p={armL} rest={DOWN} animated={live}>
            {layer('hand', <Rigged at={HAND} p={wrist} animated={live}>{at(...HAND, hand.art({ ...still, live }))}</Rigged>)}
            {o(...HAND, GRIP, paw)}
          </Rigged>
        )}
      </>
    ),
    beside: (live) => pal?.place !== 'shoulder' && layer('pal', pal && at(104, pal.place ? 32 : 107, pal.art({ ...still, live }))),
    eyes: { l: EYE_AT[0], r: EYE_AT[1], size: 3.2, style: 'dot', draw: (expression, to, live) => <EyesOf bare={kind.bare} art={eyes} dress={{ ...still, live }} expression={expression} look={to} /> },
    mouth: { x: 60, y: 68, w: 8, draw: (expression, says) => <MouthOf bare={kind.bare} art={mouth} dress={still} expression={expression} mouth={says} place={kind.mouth} /> },
    arms: {
      l: [44, 81], r: [76, 81], len: ARM, w: 9,
      draw: (side, [x, y]) => (
        <>
          {p(limb(x, y, ARM, 3.8, GRIP), paw)}
          {layer('clothes', sleeve && <>{p(limb(x, y, sleeve.long ? 11 : 6, 4.4, 5.4), sleeve.c)}{sleeve.cuff && l(`M${x - 4.3} ${y + (sleeve.long ? 13 : 8)}h8.6`, sleeve.cuff, 3)}</>)}
        </>
      ),
    },
    feet: { l: [50, 106], r: [70, 106], rx: 8.5, ry: 3.8 },
    fxAnchor: [97, 26],
  };
}
