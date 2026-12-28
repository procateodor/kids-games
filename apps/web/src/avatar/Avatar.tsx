import { memo, useMemo, useRef, type CSSProperties, type ReactNode, type Ref } from 'react';
import { useInView, useReducedMotionConfig } from 'motion/react';
import { Character, type CharacterProps } from '@poiana/ui';
import { DRAWN, dyesOf } from './catalog';
import { e, p } from './catalog/draw';
import { MOUTH_AT } from './catalog/faces';
import { UNDER } from './catalog/clothes';
import { KIND_BOX, TORSO } from './catalog/kinds';
import { CHILD } from './dress';
import { dressOf, specOf } from './spec';
import type { DrawerId, Look } from './types';

export interface AvatarProps extends Pick<CharacterProps, 'size' | 'pose' | 'expression' | 'motion' | 'react' | 'label' | 'shadow' | 'viewBox' | 'flip' | 'className' | 'style'> { look: Look; ref?: Ref<SVGSVGElement> }

/** The whole figure on the cast's rig, without its scene: it stands as the look says, unless a `pose` is given. */
export const Avatar = memo(function Avatar({ look, pose = look.stance, ...props }: AvatarProps) {
  const spec = useMemo(() => specOf(look, pose), [look, pose]);
  return <Character spec={spec} pose={pose} {...props} />;
});

interface PictureProps { size?: number; label?: string; className?: string; style?: CSSProperties }
/** A square picture cut from the rig: `box` is its left, its top and its side. */
const Picture = ({ box: [x, y, side], size, label, children, ...rest }: PictureProps & { box: readonly [number, number, number]; children: ReactNode }) => (
  <svg viewBox={`${x} ${y} ${side} ${side}`} width={size} height={size} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} focusable="false" data-slot="character" {...rest}>
    {children}
  </svg>
);

/** The head of a look and what is on it, still. */
function Head({ look, shoulders = false }: { look: Look; shoulders?: boolean }) {
  const s = useMemo(() => specOf(look), [look]);
  const draw = (d: CharacterSpecDrawing) => (typeof d === 'function' ? d(false) : d);
  return (
    <>
      {draw(s.headBack)}
      {shoulders && draw(s.body)}
      {draw(s.ears?.l?.node)}{draw(s.ears?.r?.node)}
      {s.head.node}
      {s.eyes.draw?.('happy', [0, 0], false)}
      {s.mouth.draw?.('happy', undefined, false)}
      {draw(s.accessory)}
    </>
  );
}
type CharacterSpecDrawing = ReturnType<typeof specOf>['body'];

/** The face on a disc, for a row of the league or a tab's sign; the smaller it is, the nearer it comes. */
export const AvatarFace = memo(function AvatarFace({ look, size = 48, style, ...rest }: PictureProps & { look: Look }) {
  const disc = (DRAWN.scene.find((s) => s.id === look.pieces.scene) ?? DRAWN.scene[0]!).disc;
  const box = DRAWN.hat.find((h) => h.id === look.pieces.hat)?.face ?? (size < 36 ? [24, 16, 72] as const : [16, 8, 88] as const);
  return (
    <Picture box={box} size={size} style={{ borderRadius: '50%', overflow: 'hidden', background: disc, ...style }} {...rest}>
      <Head look={look} shoulders />
    </Picture>
  );
});

const placeOf = (scene: (typeof DRAWN.scene)[number] | undefined, live = false): ReactNode => (typeof scene?.art === 'function' ? scene.art(live) : scene?.art);

/** The scene behind, filling whatever box it is put in. */
export const Scene = memo(function Scene({ look, motion = true, className, style }: Omit<PictureProps, 'size'> & { look: Look; /** What moves in it may move (while it is on the screen, and motion is not reduced). */ motion?: boolean }) {
  const scene = DRAWN.scene.find((s) => s.id === look.pieces.scene) ?? DRAWN.scene[0]!;
  const box = useRef<SVGSVGElement>(null);
  const seen = useInView(box);
  const reduced = useReducedMotionConfig();
  return (
    <svg ref={box} viewBox="0 0 200 200" preserveAspectRatio="xMidYMax meet" width="100%" height="100%" aria-hidden focusable="false" data-slot="character" className={className} style={{ display: 'block', ...style }}>
      {placeOf(scene, motion && seen && !reduced)}
    </svg>
  );
});

const bare = (look: Look, keep: Partial<Look['pieces']>): Look => ({
  ...look, pieces: { ...look.pieces, marks: 'none', hair: 'none', hat: 'none', glasses: 'none', clothes: 'none', back: 'none', hand: 'none', pal: 'none', ...keep },
});

type Box = readonly [number, number, number];
/** The smallest square round two others, on the same middle line. */
const round = ([ax, ay, a]: Box, [bx, by, c]: Box): Box => {
  const left = Math.min(ax, bx), top = Math.min(ay, by);
  const side = Math.max(Math.max(ax + a, bx + c) - left, Math.max(ay + a, by + c) - top);
  return [(Math.min(ax, bx) + Math.max(ax + a, bx + c) - side) / 2, top, side];
};
/** Keys of the face come near and are cut out of it, so they are softly rounded. */
const NEAR: CSSProperties = { borderRadius: '26%', overflow: 'hidden' };
const EYES_BOX: Box = [38, 33, 44];
const MOUTH_BOX: Box = [43, 47, 34];

/** One piece alone on a square, for its key: what goes on the face is shown on a small head in the child's own colours. */
export const PieceArt = memo(function PieceArt({ drawer, id, look, size = 64, ...rest }: PictureProps & { drawer: DrawerId; id: string; look: Look }) {
  const d = dressOf(look);
  const of = <D extends DrawerId>(name: D) => (DRAWN[name] as readonly (typeof DRAWN)[D][number][]).find((x) => x.id === id);
  if (drawer === 'kind') {
    const own = dyesOf('body', { ...look, pieces: { ...look.pieces, kind: id } });
    const body = own.some((c) => c.id === look.tints.body) ? look.tints.body : own[0]!.id;
    return <Picture box={of('kind')?.box ?? KIND_BOX} size={size} {...rest}><Head look={{ ...bare(look, { kind: id, eyes: 'dots', mouth: 'smile', hair: id === 'child' ? 'short' : 'none' }), tints: { ...look.tints, body } }} /></Picture>;
  }
  const kind = DRAWN.kind.find((k) => k.id === look.pieces.kind);
  if (drawer === 'eyes' || drawer === 'mouth' || drawer === 'marks') {
    // the mouth is a small thing on a face: its key goes where this kind has it, and shows little else
    const [x, y, side] = drawer === 'eyes' ? EYES_BOX : drawer === 'mouth' ? of('mouth')?.box ?? MOUTH_BOX : [24, 22, 72] as const;
    const [mx, my] = (drawer === 'mouth' && kind?.mouth) || MOUTH_AT;
    return <Picture box={[x + mx - MOUTH_AT[0], y + my - MOUTH_AT[1], side]} size={size} {...rest} style={{ ...NEAR, ...rest.style }}><Head look={bare(look, { [drawer]: id })} /></Picture>;
  }
  if (drawer === 'hair') return <Picture box={round(kind?.box ?? KIND_BOX, of('hair')?.box ?? KIND_BOX)} size={size} {...rest}><Head look={bare(look, { hair: id })} /></Picture>;
  if (drawer === 'scene') return <Picture box={[0, 0, 200]} size={size} {...rest}>{placeOf(of('scene'))}</Picture>;
  if (drawer === 'hat') return <Picture box={of('hat')?.box ?? [17, -15, 86]} size={size} {...rest}>{of('hat')?.back?.(d)}{of('hat')?.art(d)}</Picture>;
  if (drawer === 'glasses') return <Picture box={of('glasses')?.box ?? [28, 25, 64]} size={size} {...rest}>{of('glasses')?.lens?.(d)}{of('glasses')?.art(d)}</Picture>;
  if (drawer === 'back') return <Picture box={of('back')?.box ?? [16, 44, 88]} size={size} {...rest}>{of('back')?.art(d)}{of('back')?.front?.(d)}</Picture>;
  if (drawer === 'hand') return <Picture box={of('hand')?.box ?? [-35, -54, 68]} size={size} {...rest}>{of('hand')?.art(d)}</Picture>;
  if (drawer === 'pal') return <Picture box={of('pal')?.box ?? [-19, of('pal')?.place ? -19 : -36, 38]} size={size} {...rest}>{of('pal')?.art(d)}</Picture>;
  const spec = specOf(bare(look, { clothes: id }));
  const arm = (side: 'l' | 'r', x: number, turn: number) => <g transform={`rotate(${turn} ${x} 81)`}>{spec.arms.draw?.(side, [x, 81], false)}</g>;
  return (
    <Picture box={of('clothes')?.box ?? [28, 58, 64]} size={size} {...rest}>
      {arm('l', 42, 26)}{arm('r', 78, -26)}
      {e(50, 104, 8.5, 4.8, spec.colors.shade)}{e(70, 104, 8.5, 4.8, spec.colors.shade)}
      {p(TORSO, d.body.c)}{of('clothes')?.over && look.pieces.kind === CHILD && UNDER.art(d)}{of('clothes')?.art(d)}
    </Picture>
  );
});
