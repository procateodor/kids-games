import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { motion, useMotionValue, useTransform } from 'motion/react';
import { useTranslation } from 'react-i18next';
import type { LocalizedText, SceneProps } from '@/engine-kit/types';
import { useStage } from '@/engine-kit/stage/StageContext';
import { bindAudio } from '@/engine-kit/stage/play';
import { useAnchor } from '@/engine-kit/anchors/AnchorRegistry';
import { CharacterRenderer, type TupPose } from '@/engine-kit/characters/CharacterRenderer';
import { DropZones } from '@/engine-kit/input/DropZones';
import { Draggable } from '@/engine-kit/input/Draggable';
import { useTap } from '@/engine-kit/input/useTap';
import { StageButton } from '@/engine-kit/hud/StageButton';
import { useDirectorEnv } from '@/engine-kit/host/useDirectorEnv';
import { useAudio } from '@/platform/audio/useAudio';
import { useLocale } from '@/platform/i18n/useLocale';
import type { NavConfig } from '../schema';
import { parseMap } from '../logic/parseMap';
import { describe } from '../logic/describe';
import { cmdKey, type Cell, type Command, type NavAction, type NavEvent, type NavState } from '../logic/types';
import { HOG_MS, navDirector, type NavCtx } from './director';
import { GladeScene, gladeTime } from '@/art/glade';
import { DOCK, DPAD, feetAt, layoutFor, PAD_BTN, PALETTE, PALETTE_ORDER, RUN, slotRect, TRACK, type PadLayout } from './layout';
import { BurrowArt, CarrotArt, cellSeed, GateArt, HedgehogArt, KeyArt, NavDefs, ObstacleArt, PuddleArt, TileArt, TrailArt } from './art';
import { hogCell } from '../logic/reducer';
import { playFx } from './fx';
import { CommandArt } from './CommandBlock';
import css from './Scene.module.css';

type Props = SceneProps<NavConfig, NavState, NavAction, NavEvent>;
/** The leaf's words, kept with the engine (a lazy chunk) rather than in the shared catalogue, like a level's own texts. */
const SHORTEST: LocalizedText = { ro: 'Drumul cel mai scurt', en: 'The shortest way' };

/**
 * „Drumul lui Țup”: board, Țup, goal and carrots; the D-pad (direct) or the plan, palette and Run (program). D-120 adds
 * puddles, a key with its gates and the hedgehogs, and draws the controls' plates and the plan's slots as slabs.
 */
export function Scene({ level, state, interactive, busy, dispatch, registerDirector }: Props) {
  const config = level.config;
  const pm = parseMap(config.map);
  const layout = useMemo(() => layoutFor(config), [config]);
  const { t } = useTranslation('games');
  const { locale } = useLocale();
  const env = useDirectorEnv(config.control.speakDirections);
  const audioApi = useAudio();
  const stage = useStage();
  const c = layout.cell;
  const p = `nv${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  // Țup's position is director-owned (doc 06 §4.1): set from state on mount and whenever the queue is idle.
  const start = feetAt(layout, state.actor);
  const tup = {
    x: useMotionValue(start.x), y: useMotionValue(start.y), face: useMotionValue(state.actor.facing === 'left' ? -1 : 1),
    lift: useMotionValue(0), sx: useMotionValue(1), sy: useMotionValue(1), opacity: useMotionValue(1),
  };
  const w = 0.93 * c;
  const h = 1.2 * c;
  const left = useTransform(tup.x, (v) => v - w / 2);
  const top = useTransform(tup.y, (v) => v - h);
  useEffect(() => {
    if (busy) return;
    const p = feetAt(layout, state.actor);
    tup.x.set(p.x); tup.y.set(p.y); tup.lift.set(0); tup.sx.set(1); tup.sy.set(1); tup.opacity.set(1);
    tup.face.set(state.actor.facing === 'left' ? -1 : 1);
  }, [busy, state.actor, layout]); // eslint-disable-line react-hooks/exhaustive-deps

  const [active, setActive] = useState<number | null>(null);
  const [done, setDone] = useState(0);
  const [running, setRunning] = useState(false);
  const [trail, setTrail] = useState<Cell[]>([]);
  useEffect(() => { if (!busy) { setRunning(false); setActive(null); } }, [busy]);
  const [oneShot, setOneShot] = useState<TupPose | null>(null);
  const poseTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(poseTimer.current), []);
  const tupPose: TupPose = oneShot ?? (state.status === 'won' ? 'cheer' : audioApi.speaking ? 'talk' : 'idle');
  const root = useRef<HTMLDivElement>(null);
  const fxLayer = useRef<HTMLDivElement>(null);
  const el = useCallback((id: string) => root.current?.querySelector<HTMLElement>(`[data-el="${CSS.escape(id)}"]`) ?? null, []);

  const ctxRef = useRef<Omit<NavCtx, 'audio'>>(null as never);
  ctxRef.current = {
    ...env, config, layout, tup, el, flip: stage.flip, setActive, setDone, setRunning,
    pose: (p, ms = 900) => {
      clearTimeout(poseTimer.current);
      setOneShot(p);
      if (p) poseTimer.current = setTimeout(() => setOneShot(null), ms * env.speed);
    },
    addTrail: (cell) => setTrail((t) => (t.some((x) => x.col === cell.col && x.row === cell.row) ? t : [...t, cell])),
    fx: (kind, x, y) => (env.reduced ? Promise.resolve() : playFx(fxLayer.current, kind, x, y, c, env.speed, env.lowPerf)),
    rustle: (cell) => {
      if (env.reduced) return;
      root.current?.querySelector(`[data-tile="${cell.col},${cell.row}"] [data-tuft]`)
        ?.animate([{ rotate: '0deg' }, { rotate: '-9deg' }, { rotate: '7deg' }, { rotate: '0deg' }], { duration: 360 * env.speed, easing: 'ease-out' });
    },
    pulse: (id) => {
      const target = id === 'slots' ? root.current?.querySelectorAll<HTMLElement>('[data-empty-slot]') : root.current?.querySelectorAll<HTMLElement>(`[data-pulse="${id}"]`);
      target?.forEach((n, i) => n.animate([{ scale: 1 }, { scale: 1.08 }, { scale: 1 }], { duration: 300, delay: i * 40 }));
    },
  };
  useEffect(() => {
    registerDirector((e, signal) => navDirector({ ...ctxRef.current, audio: bindAudio(audioApi, signal) }, e, signal));
  }, [registerDirector, audioApi]);

  // Keyboard (doc 06 §9): arrows move or append; Enter runs; Backspace removes the last block.
  useEffect(() => {
    if (!interactive) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || e.ctrlKey || e.metaKey || e.altKey) return;
      const dir = ({ ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' } as const)[e.key as 'ArrowUp'];
      if (dir) {
        const command = config.control.palette.find((p) => p.dir === dir && p.times === 1);
        if (!command) return;
        e.preventDefault();
        dispatch(config.control.mode === 'direct' ? { type: 'move', command } : { type: 'append', command });
      } else if (config.control.mode === 'program' && e.key === 'Enter' && (e.target as HTMLElement)?.tagName !== 'BUTTON') {
        e.preventDefault(); dispatch({ type: 'run' });
      } else if (config.control.mode === 'program' && e.key === 'Backspace' && state.program.length) {
        e.preventDefault(); dispatch({ type: 'removeAt', index: state.program.length - 1 });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [interactive, config, dispatch, state.program.length]);

  const arrowLabel = (cmd: Command) => cmd.times > 1
    ? t('nav.withTimes', { arrow: t(`nav.arrow.${cmd.dir}`), times: t(`nav.times.${cmd.times as 2 | 3 | 4}`) })
    : t(`nav.arrow.${cmd.dir}`);
  const missing = state.collected.filter((v) => !v).length;
  const actorAway = state.actor.col !== pm.start.col || state.actor.row !== pm.start.row;
  const tupAnchor = useAnchor('actor');
  const mascotAnchor = useAnchor('mascot');
  const trackAnchor = useAnchor('track');
  // Optional mastery, never a loss (games design, doc 01 §5.1): a won plan as short as the shortest one earns a leaf.
  const minCommands = useMemo(() => {
    const v = (level.verified as { minCommands?: unknown } | undefined)?.minCommands;
    return typeof v === 'number' ? v : null;
  }, [level]);
  const shortest = config.control.mode === 'program' && state.status === 'won' && minCommands !== null && state.program.length === minCommands;

  return (
    <div ref={root} className={css.scene} data-mode={config.control.mode}>
      <GladeScene time={gladeTime(config.theme)} scale={stage.scale} />
      <NavDefs p={p} />
      {/* the board */}
      <div className={css.board} role="img" aria-label={describe(state, config, locale)}
        style={{ left: layout.origin.x - 14, top: layout.origin.y - 6, width: layout.cols * c + 28, height: layout.rows * c + 28 }} />
      {config.map.flatMap((row, r) => [...row].map((ch, col) => {
        const kind = pm.blocked[`${col},${r}`];
        const x = layout.origin.x + col * c;
        const y = layout.origin.y + r * c;
        return (
          <CellView key={`${col},${r}`} x={x} y={y} c={c} col={col} row={r} kind={ch === '_' ? 'void' : kind} p={p}
            alt={(col + r) % 2 === 1} startMarker={ch === 'S' && actorAway} puddle={ch === 'P'} />
        );
      }))}
      {trail.map((q, i) => (
        <span key={`${q.col},${q.row}`} aria-hidden="true"
          style={{ position: 'absolute', pointerEvents: 'none', left: layout.origin.x + (q.col + 0.14) * c, top: layout.origin.y + (q.row + 0.5) * c, width: 0.72 * c, height: 0.36 * c, zIndex: q.row }}>
          <TrailArt p={p} turn={((i * 37) % 30) - 15} />
        </span>
      ))}
      {/* the gates, the key and the hedgehogs (D-120) */}
      {pm.gates.map((g, i) => <GateView key={`${g.col},${g.row}`} index={i} cell={g} layout={layout} open={state.hasKey === true} p={p} />)}
      {pm.key && <KeyView cell={pm.key} c={c} origin={layout.origin} taken={state.hasKey === true} p={p} speed={env.speed} />}
      {state.hogs?.map((_, i) => <Hedgehog key={i} index={i} cell={hogCell(config, state, i)} layout={layout} p={p} ms={env.reduced ? 0 : HOG_MS * env.speed} />)}
      {/* goal and carrots */}
      <GoalView kind={pm.goal.kind} cell={pm.goal} layout={layout} missing={missing} p={p} needAll={config.rules.collectAllBeforeGoal && pm.collectibles.length > 0} />
      {pm.collectibles.map((cell, i) => (
        <Collectible key={i} index={i} cell={cell} c={c} origin={layout.origin} collected={state.collected[i] ?? false} p={p}
          signOffset={{ x: (pm.goal.col - cell.col) * c + 0.35 * c, y: (pm.goal.row - cell.row) * c - 0.35 * c }} speed={env.speed} />
      ))}
      {/* Țup */}
      <motion.div ref={tupAnchor} className={css.tup} style={{ x: left, y: top, width: w, height: h, opacity: tup.opacity, zIndex: 10 + state.actor.row }}
        data-testid="tup" data-cell={`${state.actor.col},${state.actor.row}`}>
        <div className={css.tupShadow} />
        <motion.div style={{ scaleX: tup.face, position: 'absolute', inset: 0 }}>
          <motion.div ref={mascotAnchor} style={{ y: tup.lift, scaleX: tup.sx, scaleY: tup.sy, transformOrigin: '50% 100%', position: 'absolute', inset: 0 }}>
            <CharacterRenderer character="tup" size={h} idle={!busy || tupPose !== 'idle'} pose={tupPose} speed={env.speed} />
          </motion.div>
        </motion.div>
      </motion.div>
      <div ref={fxLayer} aria-hidden="true" style={{ position: 'absolute', inset: 0, zIndex: 60, pointerEvents: 'none' }} />

      {layout.pad ? (
        <Pad pad={layout.pad} label={t('nav.dpad')}>
          {config.control.palette.map((cmd) => (
            <PadButton key={cmd.dir} command={cmd} at={layout.pad!.buttons[cmd.dir]!} label={arrowLabel(cmd)} disabled={!interactive}
              onTap={() => dispatch({ type: 'move', command: cmd })} />
          ))}
        </Pad>
      ) : (
        <>
          <div ref={trackAnchor} className={`${css.trackPlate} ${css.plate}`} data-running={running || undefined}
            style={{ left: TRACK.x, top: TRACK.y, width: TRACK.w, height: TRACK.h }} />
          <ol className={css.track} aria-label={t('nav.track')} data-running={running || undefined} data-el="track">
            {Array.from({ length: config.control.slots ?? 0 }, (_, i) => {
              const cmd = state.program[i];
              const r = slotRect(i);
              const failed = state.lastRun?.outcome === 'bumped' && state.lastRun.failedIndex === i;
              const unused = state.lastRun?.unusedFrom !== undefined && i >= state.lastRun.unusedFrom;
              return (
                <li key={i}>
                  {cmd ? (
                    <TrackBlock index={i} command={cmd} rect={r} label={t(unused ? 'nav.slotUnused' : 'nav.slot', { n: i + 1, arrow: arrowLabel(cmd) })}
                      mark={active === i ? 'active' : failed ? 'failed' : null} dim={running && i < done && active !== i} unused={unused}
                      disabled={!interactive} onTap={() => dispatch({ type: 'removeAt', index: i })} />
                  ) : (
                    <EmptySlot index={i} rect={r} label={t('nav.slotEmpty', { n: i + 1 })} />
                  )}
                </li>
              );
            })}
          </ol>
          <DropZones zones={Array.from({ length: config.control.slots ?? 0 }, (_, i) => {
            const r = slotRect(i);
            return { id: `slot:${i}`, rect: { x: r.x, y: r.y, w: r.w, h: r.h }, magnet: 24, accepts: () => true, look: 'slot' as const, label: t('nav.dropOn', { n: i + 1 }) };
          })} />
          {shortest && (
            <span className={css.leaf} role="img" aria-label={SHORTEST[locale]} data-testid="shortest-leaf"
              style={{ left: RUN.x - 330, top: TRACK.y + (TRACK.h - 64) / 2 }}>
              <LeafArt /><span>{SHORTEST[locale]}</span>
            </span>
          )}
          <StageButton rect={RUN} target="primary" variant="success" icon="play" iconSize={56} ariaLabel={t('nav.run')} anchor="run" disabled={!interactive}
            onTap={() => dispatch({ type: 'run' })} data-testid="run-button" className={running ? css.runRunning : undefined} />
          <span data-pulse="run" className={css.runPulse} style={{ left: RUN.x, top: RUN.y, width: RUN.w, height: RUN.h }} />
          <div className={`${css.dock} ${css.plate}`} data-running={running || undefined} style={{ left: DOCK.x, top: DOCK.y, width: DOCK.w, height: DOCK.h }} />
          <div className={css.palette} role="group" aria-label={t('nav.palette')} data-running={running || undefined}>
            {paletteOrder(config.control.palette).map((cmd, i) => {
              const full = state.program.length >= (config.control.slots ?? 0);
              return (
                <Draggable key={cmdKey(cmd)} id={`command:${cmdKey(cmd)}`} flipId={`command:${cmdKey(cmd)}`} anchor={`command:${cmdKey(cmd)}`}
                  home={{ x: PALETTE.x + i * (PALETTE.size + PALETTE.gap), y: PALETTE.y }} width={128} height={128} disabled={!interactive}
                  label={arrowLabel(cmd)} z={30} className={css.paletteItem}
                  onTap={() => dispatch({ type: 'append', command: cmd })}
                  onDrop={(zone) => {
                    if (!zone?.startsWith('slot:')) return false;
                    dispatch({ type: 'insert', command: cmd, index: Number(zone.slice(5)) });
                    return !full;
                  }}>
                  <span data-pulse="palette" style={{ display: 'block' }}><CommandArt command={cmd} size={128} /></span>
                </Draggable>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

/** Palette order: left, up, down, right, then multi-hop blocks in file order (doc 06 §5.2). */
function paletteOrder(palette: Command[]): Command[] {
  const singles = PALETTE_ORDER.flatMap((d) => palette.filter((p) => p.dir === d && p.times === 1));
  return [...singles, ...palette.filter((p) => p.times > 1)];
}

function CellView({ x, y, c, col, row, kind, alt, startMarker, puddle, p }: {
  x: number; y: number; c: number; col: number; row: number; kind?: string; alt: boolean; startMarker: boolean; puddle: boolean; p: string;
}) {
  const anchor = useAnchor(kind ? undefined : `cell:${col},${row}`);
  if (kind === 'void') return null;
  return (
    <>
      <div ref={anchor} className={css.tile} data-tile={`${col},${row}`} style={{ left: x, top: y, width: c, height: c, zIndex: row }} aria-hidden="true">
        {kind === 'pond' ? <ObstacleArt kind="pond" p={p} /> : <TileArt alt={alt} p={p} seed={kind || puddle ? 1 : cellSeed(col, row)} />}
        {puddle && <span className={css.puddle}><PuddleArt p={p} /></span>}
        {startMarker && <span className={css.startMarker} />}
      </div>
      {kind && kind !== 'pond' && (
        <div data-el={`obstacle:${col},${row}`} className={css.obstacle} aria-hidden="true"
          style={{ left: x + 0.08 * c, top: y + 0.02 * c, width: 0.84 * c, height: 0.84 * c, zIndex: 10 + row }}>
          <ObstacleArt kind={kind as 'rock'} p={p} />
        </div>
      )}
    </>
  );
}

function GoalView({ kind, cell, layout, missing, needAll, p }: { kind: 'carrot' | 'burrow'; cell: Cell; layout: ReturnType<typeof layoutFor>; missing: number; needAll: boolean; p: string }) {
  const anchor = useAnchor('goal');
  const c = layout.cell;
  const x = layout.origin.x + cell.col * c;
  const y = layout.origin.y + cell.row * c;
  const size = kind === 'carrot' ? { w: 0.5 * c, h: 0.72 * c } : { w: 0.9 * c, h: 0.7 * c };
  return (
    <div ref={anchor} data-el="goal" className={css.goal} aria-hidden="true" data-testid="goal"
      style={{ left: x + (c - size.w) / 2, top: y + c * 0.5 - size.h * 0.55, width: size.w, height: size.h, zIndex: 9 + cell.row }}>
      {kind === 'carrot' ? <CarrotArt p={p} /> : <BurrowArt p={p} />}
      {kind === 'burrow' && needAll && (
        <span className={css.sign} style={{ width: 0.26 * c, height: 0.26 * c, fontSize: 0.18 * c }} data-testid="burrow-sign">{missing > 0 ? missing : '✓'}</span>
      )}
    </div>
  );
}

function Collectible({ index, cell, c, origin, collected, signOffset, speed, p }: {
  index: number; cell: Cell; c: number; origin: { x: number; y: number }; collected: boolean; signOffset: { x: number; y: number }; speed: number; p: string;
}) {
  const anchor = useAnchor(`collectible:${index}`);
  return (
    <motion.div ref={anchor} className={css.collectible} aria-hidden="true" data-testid={`collectible-${index}`} data-collected={collected || undefined}
      style={{ left: origin.x + (cell.col + 0.5) * c - 0.18 * c, top: origin.y + (cell.row + 0.5) * c - 0.3 * c, width: 0.36 * c, height: 0.52 * c, zIndex: 8 + cell.row }}
      initial={false}
      animate={collected
        ? { scale: [1, 1.3, 0.4], opacity: [1, 1, 0], x: [0, 0, signOffset.x], y: [0, -0.2 * c, signOffset.y], transition: { duration: 0.52 * speed, times: [0, 0.2, 1] } }
        : { scale: 1, opacity: 1, x: 0, y: 0, transition: { duration: 0.26 * speed, delay: 0.08 * index } }}>
      <CarrotArt p={p} />
    </motion.div>
  );
}

/** The arrows' plates (layout.ts): a plus-shaped D-pad, or a round stone under each arrow at the board's edge. */
function Pad({ pad, label, children }: { pad: PadLayout; label: string; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={label} data-testid="dpad" data-kind={pad.kind} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
      {pad.plates.map((b, i) => (
        <span key={i} className={`${css.padPlate} ${css.plate}`} aria-hidden="true" style={{ left: b.x, top: b.y, width: b.w, height: b.h, borderRadius: pad.kind === 'beside' ? '50%' : 40 }} />
      ))}
      {pad.kind === 'cross' && pad.plates.length > 1 && <PawMark />}
      {children}
    </div>
  );
}

function PawMark() {
  return (
    <svg viewBox="-20 -20 40 40" width="56" height="56" aria-hidden="true"
      style={{ position: 'absolute', left: DPAD.x - 28, top: DPAD.y - 28, color: 'var(--plate-edge)' }}>
      <ellipse cx="0" cy="6" rx="9" ry="7.5" fill="currentColor" />
      <circle cx="-9" cy="-5" r="4" fill="currentColor" /><circle cx="-3" cy="-11" r="4" fill="currentColor" />
      <circle cx="4" cy="-11" r="4" fill="currentColor" /><circle cx="10" cy="-5" r="4" fill="currentColor" />
    </svg>
  );
}

function PadButton({ command, at, label, disabled, onTap }: { command: Command; at: { x: number; y: number }; label: string; disabled: boolean; onTap(): void }) {
  const tap = useTap(onTap, { disabled });
  const anchor = useAnchor(`command:${cmdKey(command)}`);
  return (
    <button ref={anchor} type="button" className={css.padButton} aria-label={label} aria-disabled={disabled || undefined}
      data-testid={`command-block-${cmdKey(command)}`} data-target="primary" data-hit={12}
      style={{ left: at.x - PAD_BTN / 2, top: at.y - PAD_BTN / 2 }} {...tap}>
      <CommandArt command={command} size={128} />
    </button>
  );
}

/** A leaf of the meadow: the shortest way was found (no score, no stars; games design „Optional mastery”). */
function LeafArt() {
  return (
    <svg viewBox="0 0 48 48" width="48" height="48" aria-hidden="true">
      <path d="M8 40 C8 18 22 6 42 6 C42 28 30 42 8 40 Z" fill="var(--leaf-500)" />
      <path d="M8 40 C8 18 22 6 42 6 C36 16 24 30 8 40 Z" fill="var(--grass-400)" />
      <path d="M10 38 C20 28 28 20 38 10" stroke="var(--grass-700)" strokeWidth="2.5" fill="none" strokeLinecap="round" />
    </svg>
  );
}

function TrackBlock({ index, command, rect, label, mark, dim, unused, disabled, onTap }: {
  index: number; command: Command; rect: { x: number; y: number; w: number; h: number }; label: string;
  mark: 'active' | 'failed' | null; dim: boolean; unused: boolean; disabled: boolean; onTap(): void;
}) {
  const tap = useTap(onTap, { disabled });
  const anchor = useAnchor(`slot:${index}`);
  const { flip } = useStage();
  return (
    <button type="button" ref={(e) => { anchor(e); flip.register(`block:${index}`, e); }} data-el={`block:${index}`} data-pulse="blocks"
      className={css.trackBlock} aria-label={label} aria-disabled={disabled || undefined} data-testid={`track-block-${index}`} data-target="object" data-hit={10}
      data-unused={unused || undefined}
      style={{ left: rect.x + 4, top: rect.y + 4, opacity: unused ? 0.45 : dim ? 0.6 : 1, filter: unused ? 'grayscale(1)' : undefined }} {...tap}>
      <CommandArt command={command} size={96} mark={mark} />
    </button>
  );
}

function EmptySlot({ index, rect, label }: { index: number; rect: { x: number; y: number; w: number; h: number }; label: string }) {
  const anchor = useAnchor(`slot:${index}`);
  return <span ref={anchor} className={css.emptySlot} data-empty-slot aria-label={label} role="img"
    style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h }}>{index + 1}</span>;
}

/** A garden gate (D-120): its element answers to the bump wobble like an obstacle; open, the door swings aside. */
function GateView({ index, cell, layout, open, p }: { index: number; cell: Cell; layout: ReturnType<typeof layoutFor>; open: boolean; p: string }) {
  const anchor = useAnchor(`gate:${index}`);
  const c = layout.cell;
  return (
    <div ref={anchor} data-el={`obstacle:${cell.col},${cell.row}`} className={css.obstacle} aria-hidden="true" data-testid={`gate-${index}`} data-open={open || undefined}
      style={{ left: layout.origin.x + (cell.col + 0.04) * c, top: layout.origin.y + (cell.row - 0.04) * c, width: 0.92 * c, height: 0.92 * c, zIndex: 10 + cell.row }}>
      <GateArt p={p} open={open} />
    </div>
  );
}

/** The key on its tile (D-120); taken, it springs up and is gone (the gates open in the same beat). */
function KeyView({ cell, c, origin, taken, speed, p }: { cell: Cell; c: number; origin: { x: number; y: number }; taken: boolean; speed: number; p: string }) {
  const anchor = useAnchor('key');
  return (
    <motion.div ref={anchor} data-el="key" className={css.collectible} aria-hidden="true" data-testid="key" data-collected={taken || undefined}
      style={{ left: origin.x + (cell.col + 0.5) * c - 0.24 * c, top: origin.y + (cell.row + 0.5) * c - 0.36 * c, width: 0.48 * c, height: 0.48 * c, zIndex: 8 + cell.row }}
      initial={false}
      animate={taken
        ? { scale: [1, 1.35, 0.3], opacity: [1, 1, 0], y: [0, -0.35 * c, -0.6 * c], transition: { duration: 0.5 * speed, times: [0, 0.3, 1] } }
        : { scale: 1, opacity: 1, y: 0, transition: { duration: 0.26 * speed } }}>
      <KeyArt p={p} />
    </motion.div>
  );
}

/**
 * A hedgehog (D-120), drawn where the shown state puts it; it walks to each new cell in `ms` (the director waits as long)
 * and turns to face the way it walks.
 */
function Hedgehog({ index, cell, layout, ms, p }: { index: number; cell: Cell; layout: ReturnType<typeof layoutFor>; ms: number; p: string }) {
  const anchor = useAnchor(`hedgehog:${index}`);
  const [seen, setSeen] = useState({ col: cell.col, row: cell.row, face: 1 });
  if (seen.col !== cell.col || seen.row !== cell.row)
    setSeen({ col: cell.col, row: cell.row, face: cell.col < seen.col ? -1 : cell.col > seen.col ? 1 : seen.face });
  const c = layout.cell;
  const w = 0.8 * c;
  const h = 0.64 * c;
  return (
    <motion.div ref={anchor} data-el={`hedgehog:${index}`} className={css.hedgehog} aria-hidden="true" data-testid={`hedgehog-${index}`} data-cell={`${cell.col},${cell.row}`}
      style={{ width: w, height: h, zIndex: 10 + cell.row }} initial={false}
      animate={{ x: layout.origin.x + (cell.col + 0.5) * c - w / 2, y: layout.origin.y + (cell.row + 0.62) * c - h * 0.7 }}
      transition={{ duration: ms / 1000, ease: 'easeInOut' }}>
      <span className={css.hedgehogFace} data-face={seen.face < 0 ? 'left' : 'right'}><HedgehogArt p={p} /></span>
    </motion.div>
  );
}
