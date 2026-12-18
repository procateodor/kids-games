import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { motion, useMotionValue, useTransform } from 'motion/react';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import type { SceneProps } from '@/engine-kit/types';
import { useStage } from '@/engine-kit/stage/StageContext';
import { bindAudio } from '@/engine-kit/stage/play';
import { useAnchor } from '@/engine-kit/anchors/AnchorRegistry';
import { CharacterRenderer, type TupPose } from '@/engine-kit/characters/CharacterRenderer';
import { SlotRow } from '@/engine-kit/input/SlotRow';
import { Tray, type TrayTile } from '@/engine-kit/input/Tray';
import { useSlotPicker } from '@/engine-kit/input/useSlotPicker';
import { StageButton } from '@/engine-kit/hud/StageButton';
import { useDirectorEnv } from '@/engine-kit/host/useDirectorEnv';
import { useAudio } from '@/platform/audio/useAudio';
import { useLocale } from '@/platform/i18n/useLocale';
import type { FillTask, JumpTask, PathConfig } from '../schema';
import { describe } from '../logic/describe';
import { editableStones, gapLabels, jumpLabel, type FillState, type JumpState, type PathAction, type PathEvent, type PathState } from '../logic';
import { sirDirector, type SirCtx } from './director';
import { BANK, BY_CARROT, CHECK, FROG, GOAL, jumpRects, LINE_Y, lineStone, lineValues, lineX, onStone, PLANK, SHELF, stoneRects, TILE, trayRects, TUP_H, TUP_W, type Rect } from './layout';
import { BrookArt, CarrotArt, EmptyStoneArt, FrogArt, JumpArt, NightSky, StoneArt, TrayPlank } from './art';
import glass from '@/ui/scenery/glass.module.css';
import slab from '@/engine-kit/art/slab.module.css';
import css from './Scene.module.css';
import { FX, S } from './styles';

type Props = SceneProps<PathConfig, PathState, PathAction, PathEvent>;

/** „Pietrele lui Țup”: the brook, its stones, Țup and the carrot; the tray and „Sari!” (fill) or the jump buttons. */
export function Scene({ level, state, interactive, busy, dispatch, registerDirector }: Props) {
  const config = level.config;
  const task = config.task;
  const { t } = useTranslation('games');
  const { locale } = useLocale();
  const env = useDirectorEnv();
  const audioApi = useAudio();
  const stage = useStage();
  const rects = useMemo(() => (task.mode === 'fill' ? stoneRects(task.stones.length) : []), [task]);

  // ------------------------------------------------------------------ Țup (director-owned while the queue plays)
  const rest = restFor(state);
  const tup = {
    x: useMotionValue(rest.x), y: useMotionValue(rest.y), lift: useMotionValue(0),
    sx: useMotionValue(1), sy: useMotionValue(1), opacity: useMotionValue(1), face: useMotionValue(1),
  };
  const left = useTransform(tup.x, (v) => v - TUP_W / 2);
  const top = useTransform(tup.y, (v) => v - TUP_H);
  useEffect(() => {
    if (busy) return;
    const p = restFor(state);
    tup.x.set(p.x); tup.y.set(p.y); tup.lift.set(0); tup.sx.set(1); tup.sy.set(1); tup.opacity.set(1); tup.face.set(1);
  }, [busy, state]); // eslint-disable-line react-hooks/exhaustive-deps

  const [oneShot, setOneShot] = useState<TupPose | null>(null);
  const poseTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(poseTimer.current), []);
  const tupPose: TupPose = oneShot ?? (state.status === 'won' ? 'cheer' : audioApi.speaking ? 'talk' : 'idle');

  // ------------------------------------------------------------------ view state the director drives
  const [arcs, setArcs] = useState(0);
  const [revealed, setRevealed] = useState<number[]>([]);
  const [overshoot, setOvershoot] = useState<number | null>(null);
  const [bitten, setBitten] = useState(false);
  const [frogAwake, setFrogAwake] = useState(false);
  useEffect(() => { if (state.status === 'playing') { setBitten(false); setArcs(0); } }, [state.status]);
  useEffect(() => { if (!busy) { setRevealed([]); setFrogAwake(false); } }, [busy]);

  const root = useRef<HTMLDivElement>(null);
  const fxLayer = useRef<HTMLDivElement>(null);
  const el = useCallback((id: string) => root.current?.querySelector<HTMLElement>(`[data-el="${CSS.escape(id)}"]`) ?? null, []);
  const all = useCallback((sel: string) => [...(root.current?.querySelectorAll<HTMLElement>(sel) ?? [])], []);
  const fx = useCallback((kind: 'ripple' | 'splash' | 'crumbs' | 'sparkle', x: number, y: number) => spawnFx(fxLayer.current, kind, x, y), []);

  const feet = useCallback((e: { at: number; value: number }) => {
    if (task.mode === 'fill') return onStone(rects[e.at]!);
    if (e.value === task.target) return { x: lineX(task, e.value), y: LINE_Y + 8 };
    return { x: lineX(task, e.value), y: LINE_Y - lineStone(task) * 0.18 };
  }, [task, rects]);

  const combo = useRef({ n: 0 });
  const ctxRef = useRef<Omit<SirCtx, 'audio'>>(null as never);
  ctxRef.current = {
    ...env, config, tup, flip: stage.flip, el, all, feet, fx, setArcs, setRevealed, setOvershoot, setBitten, setFrogAwake, combo: combo.current,
    pose: (p, ms = 900) => {
      clearTimeout(poseTimer.current);
      setOneShot(p);
      if (p) poseTimer.current = setTimeout(() => setOneShot(null), ms * env.speed);
    },
  };
  useEffect(() => {
    registerDirector((e, signal) => sirDirector({ ...ctxRef.current, audio: bindAudio(audioApi, signal) }, e, signal));
  }, [registerDirector, audioApi]);

  const tupAnchor = useAnchor('mascot');
  const goalAnchor = useAnchor('goal');
  const won = state.status === 'won';

  return (
    <div ref={root} className={css.scene} data-mode={task.mode} data-won={won || undefined}>
      <NightSky />
      <BrookArt />
      <div className={css.shimmers} style={S.layer(2)} aria-hidden="true">
        {[[360, 520, 0], [880, 640, -2400], [1180, 500, -4800]].map(([x, y, d]) => (
          <span key={x} className={`${css.shimmer} ambient`} style={{ ...S.shimmer, left: x, top: y, animationDelay: `${d}ms` }} />
        ))}
        <span className={`${css.lily} ambient`} style={{ ...S.lily, left: 1210, top: 664 }} />
      </div>
      <p className="visually-hidden">{describe(state, config, locale)}</p>

      <div ref={goalAnchor} data-el="carrot" data-testid="carrot"
        style={{ ...S.carrot, left: GOAL.x - 60, top: GOAL.y - 150, width: 120, height: 170 }}>
        <CarrotArt bitten={bitten || won} />
      </div>

      {task.mode === 'fill' && state.mode === 'fill' && (
        <FillBoard task={task} state={state} rects={rects} arcs={won && task.arcs === 'after-fill' ? task.stones.length - 1 : arcs} interactive={interactive} dispatch={dispatch} t={t} />
      )}
      {task.mode === 'jump' && state.mode === 'jump' && (
        <JumpBoard task={task} state={state} busy={busy} revealed={revealed} overshoot={overshoot} frogAwake={frogAwake} interactive={interactive} dispatch={dispatch} t={t} />
      )}

      <motion.div style={{ ...S.tup, x: left, y: top, width: TUP_W, height: TUP_H, opacity: tup.opacity }} data-testid="tup" data-pose={tupPose}>
        <div style={S.tupShadow} />
        <motion.div style={{ scaleX: tup.face, position: 'absolute', inset: 0 }}>
          <motion.div ref={tupAnchor} style={{ y: tup.lift, scaleX: tup.sx, scaleY: tup.sy, transformOrigin: '50% 100%', position: 'absolute', inset: 0 }}>
            <CharacterRenderer character="tup" size={TUP_H} idle={!busy || tupPose !== 'idle'} pose={tupPose} speed={env.speed} />
          </motion.div>
        </motion.div>
      </motion.div>
      <div ref={fxLayer} style={S.layer(40)} aria-hidden="true" />
    </div>
  );

}

/** Where Țup waits between runs: on his bank, or by the carrot once the brook is crossed. */
const restFor = (s: PathState) => (s.status === 'won' ? BY_CARROT : BANK);

type T = TFunction<'games'>;

/** A placed or tray stone, registered for FLIP under one id wherever it is drawn (`tile:T3`). */
function FlipBox({ id, children }: { id: string; children: ReactNode }) {
  const { flip } = useStage();
  const ref = useCallback((node: HTMLSpanElement | null) => flip.register(id, node), [flip, id]);
  return <span ref={ref} className={css.flipBox}>{children}</span>;
}

// ------------------------------------------------------------------ fill mode: the row and the tray
function FillBoard({ task, state, rects, arcs, interactive, dispatch, t }: {
  task: FillTask; state: FillState; rects: Rect[]; arcs: number; interactive: boolean; dispatch(a: PathAction): void; t: T;
}) {
  const onRequest = task.checking === 'on-request';
  const editable = useMemo(() => { const e = new Set(editableStones(task)); return task.stones.map((_, i) => e.has(i)); }, [task]);
  const filled = useMemo(() => task.stones.map((_, i) => {
    const tile = state.placed[i];
    if (tile !== null && tile !== undefined) return `T${tile}`;
    if (state.decoys.includes(i)) return 'D';
    return editable[i] ? null : 'G';
  }), [task, state.placed, state.decoys, editable]);
  const picker = useSlotPicker({
    filled, editable, disabled: !interactive,
    onPlace: (tileId, at) => { if (tileId.startsWith('T')) dispatch({ type: 'place', tile: Number(tileId.slice(1)), at }); },
    onClear: (at) => dispatch({ type: 'clear', at }),
  });
  const homes = useMemo(() => trayRects(task.tray.length, onRequest), [task, onRequest]);
  const tiles: TrayTile[] = task.tray.flatMap((value, i) => (state.placed.includes(i) ? [] : [{
    id: `T${i}`, index: i, home: { x: homes[i]!.x, y: homes[i]!.y }, label: t('sir.tile', { value }),
  }]));
  const marks = task.stones.map((_, i) => (state.mark === i ? 'wrong' as const : null));
  const value = (id: string, slot: number) => (id === 'G' ? task.stones[slot]! : id === 'D' ? task.decoys.find((d) => d.at === slot)!.shows : task.tray[Number(id.slice(1))]!);
  const slotLabel = (i: number, id: string | null) => {
    if (id === null) return t('sir.stone.empty', { n: i + 1 });
    const v = value(id, i);
    if (id === 'G') return t('sir.stone.given', { n: i + 1, value: v });
    return t(state.mark === i ? 'sir.stone.wrong' : 'sir.stone.placed', { n: i + 1, value: v });
  };
  const plankX = homes[0]!.x - PLANK.pad;
  return (
    <>
      <TrayPlank x={plankX} w={homes.at(-1)!.x + TILE.w + PLANK.pad - plankX} y={PLANK.y} />
      <Arcs rects={rects} labels={gapLabels(task)} shown={arcs} />
      <SlotRow picker={picker} rects={rects} label={t('sir.row')} slotLabel={slotLabel} marks={marks} anchorPrefix="stone"
        renderTile={(id, slot) => (
          <span key={`${slot}-${id}`} className={css.stoneWrap} data-el={`stone-art:${slot}`} data-testid={`stone-${slot}`} data-value={value(id, slot)}>
            {id.startsWith('T')
              ? <FlipBox id={`tile:${id}`}><StoneArt value={value(id, slot)} show={task.show} look="placed" /></FlipBox>
              : <StoneArt value={value(id, slot)} show={task.show} look="given" />}
            {state.mark === slot && <span style={S.markBadge} aria-hidden="true">!</span>}
          </span>
        )}
        renderEmpty={(slot) => (
          <span key={`${slot}-empty`} className={css.stoneWrap} data-el={`stone-art:${slot}`} data-testid={`stone-${slot}`} data-value="">
            <EmptyStoneArt />
          </span>
        )} />
      <Tray picker={picker} tiles={tiles} size={TILE} label={t('sir.tray')}
        renderTile={(id) => <FlipBox id={`tile:${id}`}><StoneArt value={task.tray[Number(id.slice(1))]!} show={task.show} look="tray" /></FlipBox>} />
      {onRequest && (
        <StageButton rect={CHECK} target="primary" variant="success" icon="play" iconSize={44} label={t('sir.check')} ariaLabel={t('sir.check')}
          anchor="check" disabled={!interactive} onTap={() => dispatch({ type: 'check' })} data-testid="check-button" className={css.check} />
      )}
    </>
  );
}

/** The step's arcs over the row, „+2” on each, or the growing steps and „×2” (after a completed row, when the level shows them). */
function Arcs({ rects, labels, shown }: { rects: Rect[]; labels: string[]; shown: number }) {
  if (shown <= 0) return null;
  return (
    <svg style={S.svgLayer(18)} viewBox="0 0 1600 900" width="1600" height="900" aria-hidden="true" focusable="false">
      {rects.slice(0, -1).map((r, i) => {
        if (i >= shown) return null;
        const a = r.x + r.w / 2; const b = rects[i + 1]!.x + rects[i + 1]!.w / 2; const y = r.y + 6;
        return (
          <g key={i} className={css.fade}>
            <path d={`M${a + 12} ${y} Q ${(a + b) / 2} ${y - 74} ${b - 12} ${y}`} style={S.arc} />
            <text x={(a + b) / 2} y={y - 50} textAnchor="middle" style={S.arcLabel}>{labels[i]}</text>
          </g>
        );
      })}
    </svg>
  );
}

// ------------------------------------------------------------------ jump mode: the number line and the jump buttons
function JumpBoard({ task, state, busy, revealed, overshoot, frogAwake, interactive, dispatch, t }: {
  task: JumpTask; state: JumpState; busy: boolean; revealed: number[]; overshoot: number | null; frogAwake: boolean; interactive: boolean; dispatch(a: PathAction): void; t: T;
}) {
  const frogAnchor = useAnchor('frog');
  const s = lineStone(task);
  const h = (s * 112) / 120;
  const landed = busy ? revealed : (state.last?.landed ?? []);
  const values = lineValues(task);
  const buttons = jumpRects(task.jumps.length);
  const last = landed.at(-1) ?? task.from;
  return (
    <>
      <div style={S.layer(4)} aria-hidden="true">
        {values.map((v) => (
          <span key={v} className={css.tick} style={{ ...S.tick, left: lineX(task, v) - 40, top: 652, fontSize: v === task.from || v === task.to ? 40 : 34 }}>{v}</span>
        ))}
        {values.slice(1, -1).map((v) => <span key={`r${v}`} style={{ ...S.mark, left: lineX(task, v) - 22, top: LINE_Y + 18 }} />)}
      </div>
      {landed.filter((v) => v !== task.target).map((v) => (
        <span key={v} className={css.landing} data-el={`landing:${v}`} data-testid={`landing-${v}`}
          style={{ left: lineX(task, v) - s / 2, top: LINE_Y - h * 0.6, width: s, height: h }}>
          <StoneArt value={v} show="numerals" look="landing" />
        </span>
      ))}
      {task.frog !== undefined && (
        <>
          <span className={css.landing} style={{ left: lineX(task, task.frog) - s / 2, top: LINE_Y - h * 0.6, width: s, height: h }}>
            <StoneArt value={null} show="numerals" look="given" />
          </span>
          <div ref={frogAnchor} className={css.frog} data-el="frog" data-testid="frog" data-awake={frogAwake || undefined}
            style={{ ...S.frog, left: lineX(task, task.frog) - FROG.w / 2, top: LINE_Y - h * 0.6 - FROG.h * 0.62, width: FROG.w, height: FROG.h }}>
            <FrogArt awake={frogAwake} />
          </div>
        </>
      )}
      {overshoot !== null && <Overshoot from={lineX(task, last)} to={Math.min(1580, lineX(task, overshoot))} />}
      {buttons.map((r, i) => {
        const size = task.jumps[i]!;
        return (
          <StageButton key={size} rect={r} target="primary" variant="sun" ariaLabel={t('sir.jump', { n: size })} anchor={`jump:${size}`}
            disabled={!interactive} onTap={() => dispatch({ type: 'jump', size })} data-testid={`jump-${size}`} className={css.jumpButton}
            label={<span data-el={`jump-btn:${size}`}><JumpArt label={jumpLabel(task, size)} /></span>} />
        );
      })}
      {task.distinctSolutions > 1 && (
        <div className={`${glass.glass} ${glass.plate}`} style={{ ...S.shelf, left: SHELF.x, top: SHELF.y, width: SHELF.w, height: SHELF.h }} role="group"
          aria-label={t('sir.found', { n: state.found.length, of: task.distinctSolutions })} data-testid="found-shelf">
          {Array.from({ length: task.distinctSolutions }, (_, i) => (
            <span key={i} className={state.found[i] !== undefined ? slab.slab : undefined} style={S.chip(state.found[i] !== undefined)} data-el={`chip:${i + 1}`} data-filled={state.found[i] !== undefined || undefined} data-testid={`chip-${i + 1}`}>
              {state.found[i] !== undefined ? jumpLabel(task, state.found[i]!) : ''}
            </span>
          ))}
        </div>
      )}
    </>
  );
}

/** Where the next jump would land: a dashed arc past the carrot and a splash. */
function Overshoot({ from, to }: { from: number; to: number }) {
  const y = LINE_Y - 10;
  return (
    <svg style={S.svgLayer(18)} viewBox="0 0 1600 900" width="1600" height="900" aria-hidden="true" focusable="false" data-testid="overshoot">
      <path d={`M${from} ${y} Q ${(from + to) / 2} ${y - 160} ${to} ${y + 20}`} fill="none" stroke="var(--retry-500)" strokeWidth="6" strokeLinecap="round" strokeDasharray="4 14" />
      <circle cx={to} cy={y + 30} r="22" fill="none" stroke="var(--white)" strokeWidth="5" opacity="0.8" />
    </svg>
  );
}

/** Transient effects, appended to the effects layer and removed when their animation ends (WAAPI, transform and opacity). */
function spawnFx(layer: HTMLDivElement | null, kind: 'ripple' | 'splash' | 'crumbs' | 'sparkle', x: number, y: number) {
  if (!layer) return;
  const make = (look: keyof typeof FX, frames: Keyframe[], ms: number, dx = 0, dy = 0, delay = 0) => {
    const n = document.createElement('span');
    Object.assign(n.style, FX[look], { position: 'absolute', display: 'block', left: `${x + dx}px`, top: `${y + dy}px` });
    layer.appendChild(n);
    const a = n.animate(frames, { duration: ms, delay, easing: 'ease-out', fill: 'both' });
    a.onfinish = () => n.remove();
    a.oncancel = () => n.remove();
  };
  if (kind === 'ripple') {
    for (let i = 0; i < 2; i++) make('ripple', [{ scale: 0.4, opacity: 0.8 }, { scale: 1.5, opacity: 0 }], 620, 0, 0, i * 160);
  } else if (kind === 'splash') {
    for (let i = 0; i < 6; i++) {
      const a = (-150 + i * 24) * (Math.PI / 180);
      make('drop', [{ translate: '0 0', opacity: 1 }, { translate: `${Math.cos(a) * 70}px ${Math.sin(a) * 90}px`, opacity: 0 }], 520);
    }
  } else if (kind === 'crumbs') {
    for (let i = 0; i < 7; i++) {
      const a = (-170 + i * 26) * (Math.PI / 180);
      make('crumb', [{ translate: '0 0', rotate: '0deg', opacity: 1 }, { translate: `${Math.cos(a) * 80}px ${Math.sin(a) * 60 + 70}px`, rotate: `${i * 70}deg`, opacity: 0 }], 640);
    }
  } else {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      make('sparkle', [{ translate: '0 0', scale: 0.3, opacity: 1 }, { translate: `${Math.cos(a) * 90}px ${Math.sin(a) * 60}px`, scale: 1, opacity: 0 }], 700, 0, 0, i * 30);
    }
  }
}
