import { cloneElement, isValidElement, memo, useEffect, useRef, useState, type CSSProperties, type ReactElement, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { MartinelArt, MARTINEL_BOX, type MartinelMouth } from '@/engine-kit/characters/Martinel';
import { TupArt, TUP_BOX, type TupMouth } from '@/engine-kit/characters/Tup';
import hero from './Hero.module.css';
import css from './Cast.module.css';

/*
 * Țup and Martinel on the landing (D-098): their eyes follow the mouse and their heads lean towards it, a tap (not the
 * start of a scroll) makes them cheer with a burst of hearts, Țup hops now and then and Martinel waves; they
 * take turns saying a line, slowly enough to leave the parent reading in peace. Decorative (aria-hidden): every
 * reaction is a bonus, nothing depends on it. Under reduced motion or on touch screens the eyes rest. Off screen
 * (`live` false: less than half of the hero on screen) nothing runs.
 *
 * The rig is a puppet of HTML layers (R3 perf, 120 Hz): the game's CharacterRenderer moves its parts as SVG groups,
 * and every frame of such a move (a blink, a word, a clap) costs a main-thread frame of style, paint and layerize. Here
 * the same art (the kit's TupArt / MartinelArt, unchanged) is cut into its moving parts (body, arms, ears, head, eyes,
 * mouth), each in its own HTML layer, stacked in the art's order; the blink, the words, the claps, the wave and the
 * hops are transforms of those layers, run by the compositor. The idle life (blinks, ear flicks, Țup's hop, Martinel's
 * claps and wave, the lines in turn) is a set of long loops packed with those moves, so at rest nothing starts or ends
 * and the main thread sleeps. The breathing is one scale on the wrapper. No filter sits above a moving layer (a drop
 * shadow there sends every move back to the main thread, measured): the soft shadow is a blurred silhouette layer of its
 * own. Data-part names and pivots are the kit's (doc 08 §4).
 */
type Gaze = { x: number; y: number };
type Who = 'tup' | 'martinel';
export type CastPose = 'idle' | 'cheer';
const REST: Gaze = { x: 0, y: 0 };
const clamp = (n: number, m: number) => Math.max(-m, Math.min(m, n));
const reduced = () => document.documentElement.dataset.reducedMotion === 'true';
const HEARTS = ['--apple-500', '--blush', '--sun-400', '--dir-left', '--violet-300'];

function useGaze(ref: React.RefObject<HTMLElement | null>, mirrored: boolean, live: boolean): Gaze {
  const [gaze, setGaze] = useState<Gaze>(REST);
  useEffect(() => {
    if (!live) return;   // off screen the eyes rest and the page's pointer moves cost nothing
    let frame = 0;
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || reduced() || !ref.current) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const r = ref.current!.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) / (window.innerWidth / 2);
        const dy = (e.clientY - (r.top + r.height * 0.3)) / (window.innerHeight / 2);
        const next = { x: clamp(dx * 5, 4) * (mirrored ? -1 : 1), y: clamp(dy * 4, 3) };
        setGaze((g) => (Math.abs(g.x - next.x) < 0.25 && Math.abs(g.y - next.y) < 0.25 ? g : next));
      });
    };
    const leave = () => setGaze(REST);
    window.addEventListener('pointermove', move, { passive: true });
    document.documentElement.addEventListener('pointerleave', leave);
    return () => { cancelAnimationFrame(frame); window.removeEventListener('pointermove', move); document.documentElement.removeEventListener('pointerleave', leave); };
  }, [ref, mirrored, live]);
  return gaze;
}

/* ---------- The puppet ---------- */

/** Pivots in art units (the kit's own transform origins), the eyes' centre line and the mouth's centre. */
const RIGS = {
  tup: { box: TUP_BOX, head: [70, 108], ears: [[50, 40], [90, 40]], arms: null, eyes: [70, 70], mouth: [70, 95] },
  martinel: { box: MARTINEL_BOX, head: [110, 136], ears: [[56, 36], [164, 36]], arms: [[52, 140], [168, 140]], eyes: [110, 75], mouth: [110, 114] },
} as const;

/** What each layer keeps of the art: `only` these parts (with the groups around them), minus the `except` parts. */
type Cut = { only?: readonly string[]; except?: readonly string[] };
const CUTS: Record<string, Cut> = {
  shade: { except: ['question', 'arm-left', 'arm-right'] },
  body: { except: ['head-group', 'arm-left', 'arm-right'] },
  head: { only: ['head-group'], except: ['ear-left', 'ear-right', 'eye-left', 'eye-right', 'mouth', 'question'] },
  eyes: { only: ['eye-left', 'eye-right'] },
  mouth: { only: ['mouth'] }, open: { only: ['mouth'] }, talk: { only: ['mouth'] },
  'ear-left': { only: ['ear-left'] }, 'ear-right': { only: ['ear-right'] },
  'arm-left': { only: ['arm-left'] }, 'arm-right': { only: ['arm-right'] },
};
type ArtProps = { children?: ReactNode; 'data-part'?: string; id?: string; fill?: unknown; stroke?: unknown };
const rebuild = (el: ReactElement<ArtProps>, kids: ReactNode) => (Array.isArray(kids) ? cloneElement(el, undefined, ...kids) : cloneElement(el, undefined, kids));

/** The art's element tree cut down to what `cut` keeps (`inside`: within a kept part); null when nothing is left. */
function carve(node: ReactNode, cut: Cut, inside: boolean): ReactNode {
  if (Array.isArray(node)) {
    const kept = node.map((n: ReactNode) => carve(n, cut, inside)).filter((n) => n !== null && n !== undefined && n !== false);
    return kept.length ? kept : null;
  }
  if (!isValidElement<ArtProps>(node)) return inside ? node : null;
  if (node.type === 'defs') return node;
  const part = node.props['data-part'];
  if (part && cut.except?.includes(part)) return null;
  const all = inside || !cut.only || (part !== undefined && cut.only.includes(part));
  const kids = node.props.children === undefined ? undefined : carve(node.props.children, cut, all);
  if (!all && (kids === null || kids === undefined)) return null;
  return kids === undefined ? node : rebuild(node, kids);
}

/** The gradients a cut layer still uses (its <defs> keeps only those). */
function used(node: ReactNode, ids: Set<string>) {
  if (Array.isArray(node)) { node.forEach((n: ReactNode) => used(n, ids)); return; }
  if (!isValidElement<ArtProps>(node) || node.type === 'defs') return;
  for (const v of [node.props.fill, node.props.stroke]) if (typeof v === 'string') for (const m of v.matchAll(/url\(#([^)]+)\)/g)) ids.add(m[1]!);
  used(node.props.children, ids);
}
function keepDefs(node: ReactNode, ids: Set<string>): ReactNode {
  if (Array.isArray(node)) return node.map((n: ReactNode) => keepDefs(n, ids));
  if (!isValidElement<ArtProps>(node)) return node;
  if (node.type === 'defs') {
    const kids = (Array.isArray(node.props.children) ? node.props.children : [node.props.children]) as ReactNode[];
    return rebuild(node, kids.filter((k) => isValidElement<ArtProps>(k) && k.props.id !== undefined && ids.has(k.props.id)));
  }
  return node.props.children === undefined ? node : rebuild(node, keepDefs(node.props.children, ids));
}

/**
 * One layer of the puppet: the kit's art (drawn by its own component, unchanged), cut down to the `show` part and the
 * gradients it paints with, so a layer holds a few elements, not the whole mascot.
 */
const Piece = memo(function Piece({ who, show, mouth = 'smile', at }:
  { who: Who; show: string; mouth?: TupMouth | MartinelMouth; at?: readonly [number, number] }) {
  const { box } = RIGS[who];
  const origin = at ? `${+((at[0] / box.width) * 100).toFixed(2)}% ${+((at[1] / box.height) * 100).toFixed(2)}%` : undefined;
  // (called as functions, not mounted: the element tree is what gets cut; each keeps its own useId)
  const art = who === 'tup' ? TupArt({ mouth: mouth as TupMouth }) : MartinelArt({ mouth: mouth as MartinelMouth });
  const cut = carve(art, CUTS[show] ?? {}, false);
  const ids = new Set<string>();
  used(cut, ids);
  return (
    <div className={css.piece} data-show={show} style={origin ? { transformOrigin: origin } : undefined}>
      <svg viewBox={`0 0 ${box.width} ${box.height}`} preserveAspectRatio="none" overflow="visible" focusable="false">{keepDefs(cut, ids)}</svg>
    </div>
  );
});

/**
 * A mascot as stacked HTML layers. `data-character`, `data-part="rig"` and `data-part="shadow"` keep the selectors of the
 * renderer that the hero sizes and shades.
 */
function Puppet({ who, size, pose, gaze, live, facing = 'right' }:
  { who: Who; size: number; pose: CastPose; gaze: Gaze; live: boolean; facing?: 'left' | 'right' }) {
  const rig = RIGS[who];
  const mouth = pose === 'cheer' ? 'open' : 'smile';
  const style = {
    width: (size * rig.box.width) / rig.box.height, height: size,
    '--_gx': `${+((clamp(gaze.x, 2.5) / rig.box.width) * 100).toFixed(2)}%`, '--_gy': `${+((clamp(gaze.y, 2) / rig.box.height) * 100).toFixed(2)}%`,
  } as CSSProperties;
  const headAt = rig.head;
  return (
    <div className={css.puppet} style={{ ...style, '--_shade': 'var(--night-900)' } as CSSProperties} data-character={who} data-pose={pose} data-live={live || undefined} aria-hidden="true">
      <div className={css.shadow} data-part="shadow" />
      <div className={css.flip} data-facing={facing}>
        <div className={css.rig} data-part="rig">
          {/* the friend's soft shadow on the glade behind it: a blurred silhouette, not a filter on the puppet (a filter
              there would take every move inside it off the compositor) */}
          <Piece who={who} show="shade" />
          <Piece who={who} show="body" />
          {rig.arms && <>
            <Piece who={who} show="arm-left" at={rig.arms[0]} />
            <Piece who={who} show="arm-right" at={rig.arms[1]} />
          </>}
          <div className={css.head} style={{ transformOrigin: `${+((headAt[0] / rig.box.width) * 100).toFixed(2)}% ${+((headAt[1] / rig.box.height) * 100).toFixed(2)}%` }}>
            <Piece who={who} show="ear-left" at={rig.ears[0]} />
            <Piece who={who} show="ear-right" at={rig.ears[1]} />
            <Piece who={who} show="head" />
            <Piece who={who} show="eyes" at={rig.eyes} />
            <Piece who={who} show="mouth" mouth={mouth} at={rig.mouth} />
            {/* the open mouth over the smile, while cheering or clapping in the idle loop */}
            <Piece who={who} show="open" mouth="open" at={rig.mouth} />
            {/* Martinel talks by opening and closing his mouth over the smile (Țup's mouth stretches instead) */}
            {who === 'martinel' && <Piece who={who} show="talk" mouth="open" at={rig.mouth} />}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- The pair ---------- */

function Hearts({ seed }: { seed: number }) {
  return (
    <span className={css.hearts}>
      {HEARTS.map((c, i) => (
        <svg key={`${seed}-${i}`} viewBox="0 0 24 22" className={css.heart}
          style={{ '--_a': `${-60 + i * 30 + ((seed * 7) % 13)}deg`, '--_d': `${i * 40}ms` } as CSSProperties}>
          <path d="M12 21 C 4 15 1 11 1 7 A 5.5 5.5 0 0 1 12 4 A 5.5 5.5 0 0 1 23 7 C 23 11 20 15 12 21 Z" fill={`var(${c})`} />
        </svg>
      ))}
    </span>
  );
}

/**
 * The friends take turns, one line each, 7 s apart: a bubble above the speaker's head while their mouth moves. The six
 * bubbles are all there, each shown in its turn by one 42 s compositor loop (Cast.module.css), with the talking mouths on
 * the same loop: changing lines takes no main-thread work (R3 perf).
 */
const LINES = [['tup', 'welcome.sayTup1'], ['bear', 'welcome.sayBear1'], ['tup', 'welcome.sayTup2'], ['bear', 'welcome.sayBear2'],
  ['tup', 'welcome.sayTup3'], ['bear', 'welcome.sayBear3']] as const;

function Bubbles({ side }: { side: 'tup' | 'bear' }) {
  const { t } = useTranslation('shell');
  return LINES.map(([who, key], k) => who === side && (
    <span key={key} className={css.say} data-side={side} data-first={k === 0 || undefined} style={{ '--_k': k } as CSSProperties}>{t(key)}</span>
  ));
}

export function Cast({ live = true, cheer = 0 }: { live?: boolean; cheer?: number }) {
  const tupRef = useRef<HTMLSpanElement>(null);
  const bearRef = useRef<HTMLSpanElement>(null);
  const tupGaze = useGaze(tupRef, false, live);
  const bearGaze = useGaze(bearRef, true, live);
  const [tup, setTup] = useState<CastPose>('idle');
  const [bear, setBear] = useState<CastPose>('idle');
  const [burst, setBurst] = useState<{ who: 'tup' | 'bear'; seed: number } | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = (fn: () => void, ms: number) => { timers.current.push(setTimeout(fn, ms)); };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  // Now and then Țup hops, Martinel claps and waves, both blink, flick an ear and say their lines: the puppets' and the
  // bubbles' own compositor loops (Cast.module.css). Only a tap goes through React.

  // A tap, not the start of a scroll: a pan ends in pointercancel (the browser took it), and a small slide is still a tap.
  const down = useRef<{ x: number; y: number } | null>(null);
  const tap = (who: 'tup' | 'bear') => ({
    onPointerDown: (e: React.PointerEvent) => { down.current = { x: e.clientX, y: e.clientY }; },
    onPointerCancel: () => { down.current = null; },
    onPointerUp: (e: React.PointerEvent) => {
      const d = down.current; down.current = null;
      if (d && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 10) poke(who, Math.round(e.timeStamp));
    },
  });
  const poke = (who: 'tup' | 'bear', seed: number) => {
    if (reduced()) return;
    setBurst({ who, seed });
    later(() => setBurst(null), 1100);
    if (who === 'tup') { setTup('cheer'); later(() => setTup('idle'), 900); }
    else { setBear('cheer'); later(() => setBear('idle'), 1300); }
  };
  // „Intră în poiană” pointed at or pressed (Hero, R5): both friends cheer, Țup first; not again until they are done.
  const cheering = useRef(false);
  useEffect(() => {
    if (!cheer || reduced() || !live || cheering.current) return;
    cheering.current = true;
    setTup('cheer'); later(() => setTup('idle'), 900);
    later(() => { setBear('cheer'); later(() => { setBear('idle'); cheering.current = false; }, 1300); }, 160);
  }, [cheer]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <span ref={tupRef} className={`${hero.tup} ${css.friend}`} style={{ '--_tilt': `${tupGaze.x * 1.6}deg` } as CSSProperties}
        data-live={live || undefined} {...tap('tup')}>
        <span className={css.castShadow} />
        <Bubbles side="tup" />
        <span className={css.breathe}><Puppet who="tup" size={330} pose={tup} gaze={tupGaze} live={live} /></span>
        {burst?.who === 'tup' && <Hearts seed={burst.seed} />}
      </span>
      <span ref={bearRef} className={`${hero.martinel} ${css.friend}`}
        style={{ '--_tilt': `${bearGaze.x * 1.2}deg` } as CSSProperties} data-live={live || undefined} {...tap('bear')}>
        <span className={css.castShadow} />
        <Bubbles side="bear" />
        <span className={css.breathe} data-slow=""><Puppet who="martinel" size={365} pose={bear} gaze={bearGaze} live={live} facing="left" /></span>
        {burst?.who === 'bear' && <Hearts seed={burst.seed} />}
      </span>
    </>
  );
}
