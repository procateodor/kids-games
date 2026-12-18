import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { SceneProps } from '@/engine-kit/types';
import { useStage } from '@/engine-kit/stage/StageContext';
import { bindAudio } from '@/engine-kit/stage/play';
import { useAnchor } from '@/engine-kit/anchors/AnchorRegistry';
import { CharacterRenderer } from '@/engine-kit/characters/CharacterRenderer';
import { DropZones } from '@/engine-kit/input/DropZones';
import { useDragContext } from '@/engine-kit/input/DragContext';
import { useDirectorEnv } from '@/engine-kit/host/useDirectorEnv';
import { useAudio } from '@/platform/audio/useAudio';
import { useLocale } from '@/platform/i18n/useLocale';
import type { BalanceConfig } from '../schema';
import { describe } from '../logic/describe';
import { messages } from '../logic/messages';
import { reduce } from '../logic/reducer';
import {
  constraintMet, expression, freeOnPans, goalSign, onPan, restAngle, sign as ribbonSign, solutionKey, sums,
  type BalanceAction, type BalanceEvent, type BalanceState, type Item, type Pan, type Place, type RibbonSign,
} from '../logic';
import { balDirector, settled, type BalCtx, type MartinelPose } from './director';
import { panAt, trayRect } from './geometry';
import { layoutPan, trayBlockH } from './layoutPan';
import { Hangers, PanFrame, ScaleFrame, useScaleMotion, type ScaleMotion } from './Scale';
import { Stumps } from './Stumps';
import { isTenFrame, Tray, tenFrameWells, trayHomes } from './Tray';
import { WeighButton } from './WeighButton';
import { EquationRibbon, ribbonText } from './EquationRibbon';
import { FoundShelf } from './FoundShelf';
import { GhostSlot } from './GhostSlot';
import { ItemSprite } from './Item';
import { BalDefs, DishArt, GoalBadgeArt, NestArt, TableArt } from './art';
import { GladeScene, gladeTime } from '@/art/glade';
import css from './Scene.module.css';

type Props = SceneProps<BalanceConfig, BalanceState, BalanceAction, BalanceEvent>;

const traySize = (i: Item) => (i.kind === 'block' ? { w: 112, h: trayBlockH(i.value) } : i.kind === 'unit' ? { w: 112, h: 112 } : { w: 124, h: 140 });

/** „Balanța lui Martinel”: the scale, its pans, the tray, the ribbon and the found shelf (doc 07 §5). */
export function Scene({ level, state, interactive, busy, dispatch, registerDirector }: Props) {
  const config = level.config;
  const onRequest = config.rules.weighing === 'on-request';
  const { t } = useTranslation('games');
  const { locale } = useLocale();
  const env = useDirectorEnv();
  const audioApi = useAudio();
  const stage = useStage();
  const drag = useDragContext();

  const held = onRequest && state.status !== 'won';
  const rest = restAngle(state, config);
  const m = useScaleMotion({ rest, held, busy, reduced: env.reduced, speed: env.speed });

  const [weighing, setWeighing] = useState(false);
  const [revealed, setRevealed] = useState<string[]>([]);
  const [oneShot, setOneShot] = useState<MartinelPose | null>(null);
  const [oneShotLean, setOneShotLean] = useState<number | undefined>(undefined);
  const [dragging, setDragging] = useState<string | null>(null);
  const oneShotTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => { if (!busy) setWeighing(false); }, [busy]);
  useEffect(() => { if (state.status === 'playing' && state.found.length === 0) setRevealed([]); }, [state.status, state.found.length]);
  useEffect(() => {
    if (!dragging) return;
    const end = () => setDragging(null);
    window.addEventListener('pointerup', end, true);
    window.addEventListener('pointercancel', end, true);
    return () => { window.removeEventListener('pointerup', end, true); window.removeEventListener('pointercancel', end, true); };
  }, [dragging]);
  useEffect(() => () => clearTimeout(oneShotTimer.current), []);
  // `watch`: Martinel's eyes follow the dragged item (doc 08 §4.3), clamped in CharacterRenderer
  const [watchGaze, setWatchGaze] = useState<{ x: number; y: number }>({ x: 4, y: 0 });
  useEffect(() => {
    if (!dragging) return;
    const move = (e: PointerEvent) => {
      const p = stage.toStage(e.clientX, e.clientY);
      const dx = p.x - 130; const dy = p.y - 500; const n = Math.hypot(dx, dy) || 1;
      setWatchGaze({ x: (dx / n) * 4, y: (dy / n) * 3 });
    };
    window.addEventListener('pointermove', move);
    return () => window.removeEventListener('pointermove', move);
  }, [dragging, stage]);

  const root = useRef<HTMLDivElement>(null);
  const el = useCallback((id: string) => root.current?.querySelector<HTMLElement>(`[data-el="${CSS.escape(id)}"]`) ?? null, []);
  const all = useCallback((sel: string) => [...(root.current?.querySelectorAll<HTMLElement>(sel) ?? [])], []);
  const heavierSpokenAt = useRef(-Infinity);

  const ctxRef = useRef<Omit<BalCtx, 'audio'>>(null as never);
  ctxRef.current = {
    ...env, config, el, all, flip: stage.flip, target: m.target, hold: m.hold, angle: m.angle, live: !onRequest, heavierSpokenAt,
    setWeighing, reveal: (id) => setRevealed((r) => (r.includes(id) ? r : [...r, id])),
    pose: (p, ms = 800, towards?: number) => {
      clearTimeout(oneShotTimer.current);
      setOneShot(p);
      setOneShotLean(p ? towards : undefined);
      if (p) oneShotTimer.current = setTimeout(() => setOneShot(null), ms * env.speed);
    },
  };
  useEffect(() => {
    registerDirector((e, signal) => balDirector({ ...ctxRef.current, audio: bindAudio(audioApi, signal) }, e, signal));
  }, [registerDirector, audioApi]);

  // ------------------------------------------------------------------ items and places
  const byId = useMemo(() => new Map(config.items.map((i) => [i.id, i])), [config]);
  const freeIds = useMemo(() => config.items.filter((i) => !i.locked).map((i) => i.id), [config]);
  const frame = useMemo(() => isTenFrame(config.items.filter((i) => !i.locked), onRequest), [config, onRequest]);
  const homes = useMemo(() => trayHomes(freeIds, Object.fromEntries(freeIds.map((id) => [id, traySize(byId.get(id)!)])), onRequest, frame),
    [freeIds, byId, onRequest, frame]);
  const exact = config.rules.freeItemsOnPans?.exact;
  const single = config.rules.dropTargets.length === 1 ? config.rules.dropTargets[0] : null;
  const ghostsOn = (side: Pan) => (exact !== undefined && single === side ? Math.max(0, exact - onPan(state, config, side).filter((i) => !i.locked).length) : 0);

  const place = (id: string, to: Place): boolean => {
    if (state.placement[id] === to) return false;
    const action: BalanceAction = { type: 'place', itemId: id, to };
    const accepted = reduce(state, action, config).events.some((e) => e.type === 'bal/move');
    dispatch(action);
    return accepted;
  };
  const onDropFor = (id: string) => (zone: string | null) => {
    if (!zone) return false;
    return place(id, zone === 'tray' ? 'tray' : (zone.slice(4) as Pan));
  };
  const words = messages[locale];
  const label = (i: Item, at: Place) => {
    if (i.kind === 'mystery') return i.tag ? `${t('bal.sack')} (${words.tagWord(i.tag)})` : t('bal.sack');
    if (i.kind === 'pumpkin') return words.pumpkin(i.value);
    const where = i.locked ? 'locked' : at;
    return i.kind === 'block' ? t(`bal.block.${where}`, { n: i.value }) : t(`bal.apple.${where}`);
  };
  const sprite = (i: Item, at: Place, home: { x: number; y: number }, size: { w: number; h: number }, z: number) => (
    <ItemSprite key={i.id} item={i} place={at} home={home} w={size.w} h={size.h} label={label(i, at)} z={z}
      disabled={!interactive} pips={config.display.pips} revealed={revealed.includes(i.id) || state.status === 'won'}
      onPick={() => setDragging(i.id)} onDrop={onDropFor(i.id)} onPoke={() => dispatch({ type: 'poke', itemId: i.id })} />
  );

  // Keyboard (doc 07 §9): with an item selected, ← / → place it on a pan, ↓ returns it to the tray.
  useEffect(() => {
    if (!interactive) return;
    const onKey = (e: KeyboardEvent) => {
      const sel = drag.selected;
      if (!sel || !byId.has(sel.id) || e.ctrlKey || e.metaKey || e.altKey) return;
      const zone = ({ ArrowLeft: 'pan:left', ArrowRight: 'pan:right', ArrowDown: 'tray' } as Record<string, string>)[e.key];
      if (!zone) return;
      e.preventDefault();
      sel.onDrop(zone);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [interactive, drag.selected, byId]);

  // ------------------------------------------------------------------ ribbon (sign applied when the beam rests)
  const viewState: BalanceState = revealed.length ? { ...state, status: 'won' } : state;
  const computedSign = ribbonSign(state, config);
  const [shownSign, setShownSign] = useState<RibbonSign>(computedSign);
  useEffect(() => {
    if (computedSign === shownSign) return;
    if (computedSign === 'pending') { setShownSign(computedSign); return; }
    const ac = new AbortController();
    const id = requestAnimationFrame(() => {
      void settled(m.angle, m.target.get(), ac.signal, 1100 * env.speed).then(() => { if (!ac.signal.aborted) setShownSign(computedSign); });
    });
    return () => { ac.abort(); cancelAnimationFrame(id); };
  }, [computedSign]); // eslint-disable-line react-hooks/exhaustive-deps
  const leftTerms = expression('left', viewState, config);
  const rightTerms = expression('right', viewState, config);

  // ------------------------------------------------------------------ Martinel's resting pose (doc 08 §5.6)
  const s = sums(state, config);
  const showing: number | null = onRequest ? (state.lastWeigh ? state.lastWeigh.d : null) : (s.left === 0 && s.right === 0 ? null : s.d);
  let restPose: MartinelPose = 'idle';
  let lean = 0;
  if (state.status === 'won') restPose = 'cheer';
  else if (dragging) restPose = 'watch';
  else if (showing === null) restPose = 'idle';
  else if (showing !== 0) { restPose = Math.abs(showing) >= 3 ? 'lean' : 'think'; lean = Math.sign(showing) * Math.min(6, 2 + Math.abs(showing)); }
  else if (!constraintMet(state, config)) restPose = 'think';
  const pose: MartinelPose = oneShot ?? (audioApi.speaking && restPose !== 'cheer' ? 'talk' : restPose);
  // a one-shot lean (a rejected drop) points at the pan that takes the item
  const leanTo = oneShot && oneShotLean !== undefined ? oneShotLean : null;
  if (leanTo !== null) lean = leanTo;
  // his eyes follow the heavier pan, as his head leans towards it (games design P2)
  const gaze = pose === 'peek' ? { x: 4, y: -1 } : pose === 'watch' ? watchGaze
    : leanTo !== null ? { x: Math.sign(leanTo) * 4, y: 2 }
    : (pose === 'lean' || pose === 'think') && showing ? { x: Math.sign(showing) * 4, y: 2 } : undefined;

  const ready = onRequest && interactive && state.lastWeigh === null && freeOnPans(state, config).length > 0 && constraintMet(state, config);
  const firstInTray = freeIds.find((id) => state.placement[id] === 'tray');
  const trayFirst = useAnchor('tray:first');
  const mascot = useAnchor('mascot');
  const showRibbon = config.display.equation !== 'none';
  // a heavier / lighter goal without a ribbon shows its flag on the goal pan's beam end (D-120)
  const { type: goalType, side: goalSide } = config.goal;
  const badgeOn = (side: Pan) => (!showRibbon && goalType !== 'balance' && goalSide === side ? goalType : null);
  const tr = trayRect(onRequest);

  const zones = (['left', 'right'] as const).map((side) => {
    const p = panAt(side, rest);
    return {
      id: `pan:${side}`, rect: { x: p.x - 210, y: p.y - 230, w: 420, h: 300 }, magnet: 64, look: 'pan' as const,
      accepts: () => config.rules.dropTargets.includes(side), label: t(`bal.dropOn.${side}`),
    };
  });

  return (
    <div ref={root} className={css.scene} data-weighing={weighing || undefined}>
      <GladeScene time={gladeTime(config.theme)} scale={stage.scale} fringe={false} />
      <BalDefs />
      <div ref={mascot} className={css.martinel} data-pose={pose} data-testid="martinel" style={{ left: 20, top: 416, width: 220, height: 260 }}>
        <CharacterRenderer character="martinel" size={260} idle={!busy || pose !== 'idle'} pose={pose} lean={lean} gaze={gaze} speed={env.speed} />
      </div>
      <ScaleFrame m={m} describe={describe(state, config, locale)} />
      {onRequest && <Stumps y={m.stumpY} />}
      <div className={css.table} style={{ left: -1100, top: 676, width: 3800, height: 26 }}><TableArt /></div>
      <Hangers at={m.left} />
      <Hangers at={m.right} />
      <span className={css.beamCover} aria-hidden="true" />
      {/* a level line of sparkles along the beam when it balances (games design P2) */}
      {Array.from({ length: 8 }, (_, i) => (
        <span key={i} className={css.sparkle} data-sparkle={Math.floor(i / 2)} aria-hidden="true"
          style={{ left: 800 - 9 + (i % 2 ? 1 : -1) * (70 + Math.floor(i / 2) * 76), top: 376 - 9 - 30 }} />
      ))}

      {/* Free items in the tray come first in the DOM so that Tab visits them first (doc 07 §9). */}
      <Tray onRequest={onRequest} dim={weighing} wells={frame ? tenFrameWells(homes, freeIds) : undefined} />
      <div className={css.trayItems} data-running={weighing || undefined}>
        {freeIds.filter((id) => state.placement[id] === 'tray').map((id) => sprite(byId.get(id)!, 'tray', homes[id]!, traySize(byId.get(id)!), 40))}
      </div>
      {firstInTray && <span ref={trayFirst} className={css.anchorBox} style={{ left: homes[firstInTray]!.x, top: homes[firstInTray]!.y, width: 112, height: 112 }} />}

      {(['left', 'right'] as const).map((side) => (
        <PanView key={side} side={side} m={m} items={onPan(state, config, side)} ghosts={ghostsOn(side)} badge={badgeOn(side)}
          z={dragging && state.placement[dragging] === side ? 60 : 20} sprite={sprite} />
      ))}

      <DropZones zones={[...zones, { id: 'tray', rect: tr, magnet: 0, look: 'plate', accepts: () => true, label: t('bal.dropOn.tray') }]} />

      {showRibbon && (
        <EquationRibbon left={leftTerms} right={rightTerms} sign={shownSign} goal={goalSign(config)}
          text={ribbonText(leftTerms, rightTerms, shownSign, { unknown: t('bal.unknown'), blank: t('bal.blank'), pending: t('bal.pending'), tagWord: words.tagWord })} />
      )}
      {config.goal.distinctSolutions > 1 && (
        <FoundShelf of={config.goal.distinctSolutions} found={state.found} label={t('bal.found', { n: state.found.length, of: config.goal.distinctSolutions })} />
      )}
      {onRequest && <WeighButton weighing={weighing} disabled={!interactive} readyKey={ready ? solutionKey(state, config) : null} reduced={env.reduced} onWeigh={() => dispatch({ type: 'weigh' })} />}
    </div>
  );
}

function PanView({ side, m, items, ghosts, badge, z, sprite }: {
  side: Pan; m: ScaleMotion; items: Item[]; ghosts: number; badge: 'heavier' | 'lighter' | null; z: number;
  sprite(i: Item, at: Place, home: { x: number; y: number }, size: { w: number; h: number }, z: number): React.ReactNode;
}) {
  const anchor = useAnchor(`pan:${side}`);
  const placed = layoutPan(items, ghosts);
  const byId = new Map(items.map((i) => [i.id, i]));
  const lockedApples = items.some((i) => i.locked && i.kind === 'unit');
  return (
    <PanFrame at={side === 'left' ? m.left : m.right} z={z} side={side}>
      <div className={css.panLoad} data-el={`pan-load:${side}`}>
        {badge && <span className={css.goalBadge} data-el={`goal:${side}`} data-goal={badge} aria-hidden="true"><GoalBadgeArt type={badge} /></span>}
        <span className={css.glow} data-glow data-el={`glow:${side}`} aria-hidden="true" />
        <span className={css.miss} data-el={`miss:${side}`} aria-hidden="true" />
        <div ref={anchor} className={css.dish} data-testid={`pan-${side}`}><DishArt /></div>
        {lockedApples && <span className={css.nest}><NestArt width={404} /></span>}
        <div className={css.panItems} data-el={`pan-items:${side}`}>
          {placed.map((p) => (p.kind === 'ghost'
            ? <GhostSlot key={p.id} x={p.x} y={p.y} index={Number(p.id.slice(6))} />
            : sprite(byId.get(p.id)!, side, { x: p.x, y: p.y }, { w: p.w, h: p.h }, 2)))}
        </div>
      </div>
    </PanFrame>
  );
}
