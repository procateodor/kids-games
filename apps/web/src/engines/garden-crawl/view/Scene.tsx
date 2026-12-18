import { type PointerEvent as ReactPointerEvent, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import type { LocalizedText, SceneProps } from '@/engine-kit/types';
import { useStage } from '@/engine-kit/stage/StageContext';
import { bindAudio } from '@/engine-kit/stage/play';
import { useAnchor } from '@/engine-kit/anchors/AnchorRegistry';
import { useTap } from '@/engine-kit/input/useTap';
import { useDirectorEnv } from '@/engine-kit/host/useDirectorEnv';
import { useAudio } from '@/platform/audio/useAudio';
import { useLocale } from '@/platform/i18n/useLocale';
import { GladeScene, gladeTime } from '@/art/glade';
import glass from '@/ui/scenery/glass.module.css';
import slab from '@/engine-kit/art/slab.module.css';
import type { CrawlConfig } from '../schema';
import { describe } from '../logic/describe';
import { bugCell, bugFacing, currentLeaf, leafLabel } from '../logic/reducer';
import { MAX_HEARTS, RAINBOW_STEPS, SLOW_STEPS, key, stepMs, type Cell, type CrawlAction, type CrawlEvent, type CrawlState, type Direction, type Item as GardenItem, type Power } from '../logic/types';
import { crawlDirector, type CrawlCtx } from './director';
import { cellXY, layoutFor, padAt, type CrawlLayout } from './layout';
import { ArrowArt, BudArt, BugArt, BurrowArt, cellSeed, HeadArt, LeafArt, PowerArt, RockArt, SegmentArt, TileArt } from './art';
import css from './Scene.module.css';

type Props = SceneProps<CrawlConfig, CrawlState, CrawlAction, CrawlEvent>;
const ORDER: Direction[] = ['up', 'left', 'right', 'down'];
const KEYS: Record<string, Direction> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right' };

/** The game's own words (kept in its lazy chunk, like a level's texts). */
const T = {
  pad: { ro: 'Săgeți: încotro merge Ilinca', en: 'Arrows: where Ilinca crawls' },
  arrow: {
    up: { ro: 'Sus', en: 'Up' }, down: { ro: 'Jos', en: 'Down' }, left: { ro: 'Stânga', en: 'Left' }, right: { ro: 'Dreapta', en: 'Right' },
  } as Record<Direction, LocalizedText>,
  next: { ro: 'Următoarea', en: 'Next' },
  done: { ro: 'Gata!', en: 'Done!' },
  hearts: { ro: 'Inimi', en: 'Hearts' },
  leaves: { ro: 'Frunzele', en: 'The leaves' },
  press: { ro: 'Glisează sau apasă o săgeată!', en: 'Swipe or press an arrow!' },
  power: {
    heart: { ro: 'O inimă: te apără la o lovitură', en: 'A heart: it shields you from one bump' },
    snail: { ro: 'Melcul: totul merge încet', en: 'The snail: everything goes slowly' },
    scissors: { ro: 'Foarfeca: o coadă mai scurtă', en: 'The scissors: a shorter tail' },
    rainbow: { ro: 'Surpriză: Ilinca curcubeu!', en: 'Surprise: rainbow Ilinca!' },
  } as Record<Power, LocalizedText>,
  gift: { ro: 'Cadou!', en: 'A gift!' },
  finish: { ro: 'Gata! Ia abțibildul', en: 'Done! Get your sticker' },
  toGoal: { ro: 'Până la abțibild', en: 'Until the sticker' },
  keepGoing: { ro: 'Sau numără mai departe!', en: 'Or keep counting!' },
  milestone: { ro: 'Ai numărat până la', en: 'You counted up to' },
  bloom: { ro: 'Floarea s-a deschis!', en: 'The flower opened!' },
  record: { ro: 'Recordul tău', en: 'Your best' },
  newRecord: { ro: 'Record nou! Mai departe!', en: 'A new best! Keep going!' },
} satisfies Record<string, unknown>;

/** „Grădina Ilincăi”: the garden board, Ilinca, the leaves and power-ups, the status plate and the D-pad. */
export function Scene({ level, state, interactive, busy, dispatch, registerDirector, personalBest = 0 }: Props) {
  const config = level.config;
  const layout = useMemo(() => layoutFor(config), [config]);
  const { locale } = useLocale();
  const env = useDirectorEnv();
  const audioApi = useAudio();
  const stage = useStage();
  const c = layout.cell;
  const [mood, setMood] = useState<'oops' | 'cheer' | null>(null);
  const [toast, setToast] = useState<{ power?: Power; gift?: boolean; milestone?: string; bloom?: boolean; record?: boolean; n: number } | null>(null);
  const [bursts, setBursts] = useState<Array<{ id: number; kind: string; col: number; row: number }>>([]);
  const [shaking, setShaking] = useState(0);
  const [pressed, setPressed] = useState<Direction | null>(null);
  const timers = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());
  const later = useCallback((fn: () => void, ms: number) => {
    const t = setTimeout(() => { timers.current.delete(t); fn(); }, ms);
    timers.current.add(t);
  }, []);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const ctxRef = useRef<Omit<CrawlCtx, 'audio'>>(null as never);
  ctxRef.current = {
    speed: env.speed, reduced: env.reduced,
    mood: (m, ms = 900) => { setMood(m); if (m) later(() => setMood(null), ms * env.speed); },
    burst: (kind, col, row) => {
      if (env.reduced) return;
      const id = Math.random();
      setBursts((b) => [...b, { id, kind, col, row }]);
      later(() => setBursts((b) => b.filter((x) => x.id !== id)), 700);
    },
    toast: (power, gift) => { setToast((t) => ({ power, gift, n: (t?.n ?? 0) + 1 })); later(() => setToast(null), 2200); },
    cheer: (label) => { setToast((t) => ({ milestone: label, n: (t?.n ?? 0) + 1 })); later(() => setToast(null), 2600); },
    bloom: () => { setToast((t) => ({ bloom: true, n: (t?.n ?? 0) + 1 })); later(() => setToast(null), 2200); },
    shake: () => setShaking((n) => n + 1),
  };
  useEffect(() => {
    registerDirector((e, signal) => crawlDirector({ ...ctxRef.current, audio: bindAudio(audioApi, signal) }, e, signal));
  }, [registerDirector, audioApi]);

  // The last arrow pressed since the previous step: the next tick carries it, so a quick press is never lost to an
  // animation still playing (the host takes no action while busy).
  const queued = useRef<Direction | undefined>(undefined);
  const dispatchRef = useRef(dispatch);
  dispatchRef.current = dispatch;
  const statusRef = useRef(state.status);
  statusRef.current = state.status;
  const steer = useCallback((dir: Direction) => {
    queued.current = dir;
    setPressed(dir);
    later(() => setPressed((p) => (p === dir ? null : p)), 160);
    // waiting (at the start or after a bump): an arrow starts her at once
    if (statusRef.current === 'ready' || statusRef.current === 'stopped') {
      dispatchRef.current({ type: 'tick', dir });
      queued.current = undefined;
    }
  }, [later]);

  // The garden's clock: only while she crawls and the play screen is in front (no menu, no teacher bar). The snail
  // slows it; the „slower animations” setting slows it too.
  const live = state.status === 'moving' && (interactive || busy);
  // the endless garden quickens a little every five leaves (to 72 % of the pace at most); the snail slows it again
  const ramp = config.endless ? Math.max(0.72, 1 - 0.04 * Math.floor(state.next / 5)) : 1;
  const ms = Math.round(stepMs[config.speed] * ramp * (state.slow > 0 ? 1.8 : 1) * Math.max(1, env.speed));
  useEffect(() => {
    if (!live) return;
    const id = setInterval(() => {
      dispatchRef.current({ type: 'tick', dir: queued.current });
      queued.current = undefined;
    }, ms);
    return () => clearInterval(id);
  }, [live, ms]);

  // Keyboard: the arrows (and W A S D) steer.
  useEffect(() => {
    if (!interactive && !busy) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || e.ctrlKey || e.metaKey || e.altKey) return;
      const dir = KEYS[e.key];
      if (!dir) return;
      e.preventDefault();
      steer(dir);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [interactive, busy, steer]);

  // Swipe or tap on the garden (D-121): a swipe steers its way; a tap steers towards the tapped side of her head. The
  // pad stays for those who like buttons, the keyboard for laptops.
  const swipeFrom = useRef<{ x: number; y: number } | null>(null);
  const onBoardDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!interactive && !busy) return;
    swipeFrom.current = { x: e.clientX, y: e.clientY };
  };
  const onBoardUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const from = swipeFrom.current;
    swipeFrom.current = null;
    if (!from || (!interactive && !busy)) return;
    let dx = e.clientX - from.x, dy = e.clientY - from.y;
    if (Math.hypot(dx, dy) < 18) {
      // a tap: from her head to the tapped point
      const r = e.currentTarget.getBoundingClientRect();
      const k = r.width / (layout.cols * c + 2 * BED);
      const head = cellXY(layout, state.body[0]!);
      dx = e.clientX - (r.left + (head.x - layout.origin.x + BED + c / 2) * k);
      dy = e.clientY - (r.top + (head.y - layout.origin.y + BED + c / 2) * k);
      if (Math.hypot(dx, dy) < c * k * 0.5) return;
    }
    steer(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
  };
  // a new personal best during an endless run: cheered once
  const cheered = useRef(false);
  useEffect(() => {
    if (!config.endless || cheered.current || personalBest <= 0 || state.next <= personalBest) return;
    cheered.current = true;
    setToast({ record: true, n: Date.now() });
    later(() => setToast((t) => (t?.record ? null : t)), 2600);
  }, [config.endless, personalBest, state.next, later]);

  const boardAnchor = useAnchor('board');
  const actorAnchor = useAnchor('actor');
  const hudAnchor = useAnchor('hud');
  const next = currentLeaf(state, config);
  const finishAnchor = useAnchor('finish');
  const canFinish = !!config.endless && state.next >= config.endless.goal && state.status !== 'won';
  const rainbow = state.rainbow > 0;
  const waiting = state.status === 'ready' || state.status === 'stopped';
  // the glide lasts the whole step, so she moves on without a pause between cells (D-122)
  const glide = env.reduced ? 0 : ms;
  // through a burrow a segment pops out of the far hole instead of gliding across the garden (D-120)
  const holes = useMemo(() => new Set((config.burrows ?? []).flatMap((b) => [key(b.a), key(b.b)])), [config.burrows]);
  const lastBody = useRef<Cell[]>(state.body);
  useEffect(() => { lastBody.current = state.body; }, [state.body]);
  const popped = (i: number) => {
    const was = lastBody.current[i], now = state.body[i]!;
    return !!was && holes.has(key(now)) && Math.abs(was.col - now.col) + Math.abs(was.row - now.row) > 1;
  };
  const segStyle = (i: number): CSSProperties => {
    const p = cellXY(layout, state.body[i]!);
    const shrink = i === 0 ? 0 : Math.min(0.24, 0.06 + i * 0.012);
    // moved by a transform, not left/top: the browser glides it without laying the page out again each frame (D-122)
    return { transform: `translate(${p.x + c * shrink / 2}px, ${p.y + c * shrink / 2}px)`, width: c * (1 - shrink), height: c * (1 - shrink), zIndex: 40 - Math.min(i, 30), transitionDuration: `${popped(i) ? 0 : glide}ms` };
  };
  const budLabel = (after: number) => (config.endless ? leafLabel(config, after - 1) : config.targets[after - 1]?.label ?? String(after));

  return (
    <div className={css.scene} data-shaking={shaking % 2 ? 'a' : shaking ? 'b' : undefined}>
      <GladeScene time={gladeTime(config.theme)} scale={stage.scale} />
      {/* the board */}
      <div ref={boardAnchor} className={css.board} role="img" aria-label={describe(state, config, locale)} data-testid="garden"
        style={{ left: layout.origin.x - BED, top: layout.origin.y - BED, width: layout.cols * c + 2 * BED, height: layout.rows * c + 2 * BED }}
        onPointerDown={onBoardDown} onPointerUp={onBoardUp} onPointerCancel={() => { swipeFrom.current = null; }} />
      {config.endless && <Blooms count={Math.floor(state.next / 5)} layout={layout} />}
      {Array.from({ length: config.rows }, (_, row) => Array.from({ length: config.cols }, (_, col) => (
        <span key={`${col},${row}`} className={css.tile} aria-hidden="true" style={{ left: layout.origin.x + col * c, top: layout.origin.y + row * c, width: c, height: c }}>
          <TileArt alt={(col + row) % 2 === 1} seed={cellSeed(col, row)} />
        </span>
      )))}
      {config.rocks.map((r) => {
        const p = cellXY(layout, r);
        return <span key={`r${r.col},${r.row}`} className={css.thing} aria-hidden="true" style={{ left: p.x, top: p.y, width: c, height: c }}><RockArt /></span>;
      })}
      {/* the twists (D-120): burrows dug into the turf, the ladybugs' paths, buds closed or open, the ladybugs */}
      {(config.burrows ?? []).map((b, i) => [b.a, b.b].map((h, k) => {
        const p = cellXY(layout, h);
        return <Burrow key={`o${i}${k}`} index={i} first={k === 0} at={p} c={c} />;
      }))}
      {(config.bugs ?? []).map((b, i) => b.route.map((r) => {
        const p = cellXY(layout, r);
        return <span key={`t${i}${r.col},${r.row}`} className={css.trail} aria-hidden="true" style={{ left: p.x, top: p.y, width: c, height: c }} />;
      }))}
      {(config.buds ?? []).map((b, i) => (
        <Bud key={`f${i}`} index={i} at={cellXY(layout, b)} c={c} open={state.next >= b.after} label={budLabel(b.after)} />
      ))}
      {(config.bugs ?? []).map((b, i) => (
        <Bug key={`b${i}`} index={i} at={cellXY(layout, bugCell(b, state.bugs[i] ?? 0))} c={c} dir={bugFacing(b, state.bugs[i] ?? 0)} glide={glide} />
      ))}
      {config.decoys.map((d) => {
        const p = cellXY(layout, d);
        return <span key={`d${d.col},${d.row}`} className={css.thing} aria-hidden="true" style={{ left: p.x + c * 0.08, top: p.y + c * 0.04, width: c * 0.84, height: c * 0.84 }}><LeafArt label={d.label} state="decoy" /></span>;
      })}
      {config.endless
        ? state.leaf && <Leaf key={`e${state.next}`} index={0} label={state.leaf.label} at={cellXY(layout, state.leaf)} c={c} eaten={false} isNext fresh />
        : config.targets.map((t, i) => <Leaf key={`t${i}`} index={i} label={t.label} at={cellXY(layout, t)} c={c} eaten={i < state.next} isNext={i === state.next} />)}
      {config.items.map((it, i) => <Item key={`i${i}`} index={i} kind={it.kind} at={cellXY(layout, it)} c={c} taken={state.taken[i] ?? false} />)}
      {state.extra.map((it: GardenItem, i) => <Item key={`x${it.col},${it.row}`} index={config.items.length + i} kind={it.kind} at={cellXY(layout, it)} c={c} taken={false} fresh />)}

      {/* Ilinca, tail first so her head is on top */}
      {state.body.map((_, i) => state.body.length - 1 - i).map((i) => (
        <span key={i} ref={i === 0 ? actorAnchor : undefined} className={i === 0 ? css.head : css.segment} aria-hidden="true" data-testid={i === 0 ? 'crawler-head' : undefined}
          data-cell={i === 0 ? `${state.body[0]!.col},${state.body[0]!.row}` : undefined} style={segStyle(i)}>
          {i === 0 ? <HeadArt dir={state.dir} rainbow={rainbow} mood={mood ?? (state.status === 'won' ? 'cheer' : 'happy')} /> : <SegmentArt index={i} rainbow={rainbow} />}
        </span>
      ))}
      {bursts.map((b) => {
        const p = cellXY(layout, b);
        return <span key={b.id} className={css.burst} data-kind={b.kind} aria-hidden="true" style={{ left: p.x, top: p.y, width: c, height: c }} />;
      })}
      {waiting && state.status !== 'won' && (
        <span className={`${css.bubble} ${glass.glass}`} aria-hidden="true"
          data-below={state.body[0]!.row === 0 || undefined}
          style={{ left: cellXY(layout, state.body[0]!).x + c / 2, top: state.body[0]!.row === 0 ? cellXY(layout, state.body[0]!).y + c + 12 : cellXY(layout, state.body[0]!).y - 12 }}>{T.press[locale]}</span>
      )}

      {/* the status plate */}
      <div ref={hudAnchor} className={`${css.hud} ${slab.slab}`} style={{ left: layout.hud.x, top: layout.hud.y, width: layout.hud.w, height: layout.hud.h - 8 }} data-testid="crawl-hud">
        {/* D-123: the leaves (all of a fixed level's, in order: eaten ones faded, the next one lit; in the endless garden the
            next one and the child's record), then the hearts and the power-ups, one section under the other */}
        <section className={css.hudSection}>
          <span className={css.hudLabel}>{config.endless ? (next ? T.next[locale] : T.done[locale]) : T.leaves[locale]}</span>
          {config.endless ? (
            <div className={css.hudNext}>
              <span className={css.hudLeaf}>{next ? <LeafArt label={next.label} state="next" /> : <PowerArt kind="heart" />}</span>
              {Math.max(personalBest, state.next) > 0 && (
                <span className={css.best} data-beaten={state.next > personalBest && personalBest > 0 || undefined}>
                  {T.record[locale]}: <b>{Math.max(personalBest, state.next)}</b>
                </span>
              )}
            </div>
          ) : (
            <ol className={css.leafRow}>
              {config.targets.map((tg, i) => (
                <li key={i} className={css.leafChip} data-state={i < state.next ? 'eaten' : i === state.next ? 'next' : 'later'}>
                  <LeafArt label={tg.label} state={i < state.next ? 'later' : i === state.next ? 'next' : 'later'} />
                </li>
              ))}
            </ol>
          )}
        </section>
        <span className={css.hudDivider} aria-hidden="true" />
        <section className={css.hudSection}>
          <span className={css.hudLabel}>{T.hearts[locale]}</span>
          <div className={css.hudRow}>
            <span className={css.hearts} role="img" aria-label={`${T.hearts[locale]}: ${state.hearts}`}>
              {Array.from({ length: MAX_HEARTS }, (_, i) => <span key={i} className={css.heart} data-on={i < state.hearts || undefined}><PowerArt kind="heart" /></span>)}
            </span>
            <span className={css.powers} aria-hidden="true">
              {state.slow > 0 && <Meter kind="snail" left={state.slow / SLOW_STEPS} />}
              {rainbow && <Meter kind="rainbow" left={state.rainbow / RAINBOW_STEPS} />}
            </span>
          </div>
        </section>
      </div>
      {toast && (
        <div key={toast.n} className={`${css.toast} ${glass.glass}`} role="status" data-milestone={toast.milestone ? true : undefined}
          style={{ left: layout.toast.x, top: layout.toast.y, width: layout.toast.w }}>
          <span className={css.toastIcon}>{toast.record ? <PowerArt kind="rainbow" /> : toast.milestone ? <LeafArt label={toast.milestone} state="next" /> : toast.bloom ? <BudArt open label="" /> : <PowerArt kind={toast.power!} />}</span>
          <span>{toast.record ? T.newRecord[locale] : toast.milestone ? `${T.milestone[locale]} ${toast.milestone}! ${T.keepGoing[locale]}` : toast.bloom ? T.bloom[locale] : `${toast.gift ? `${T.gift[locale]} ` : ''}${T.power[toast.power!][locale]}`}</span>
        </div>
      )}

      {/* the D-pad */}
      <div role="group" aria-label={T.pad[locale]} data-testid="crawl-pad" className={css.padGroup}>
        {ORDER.map((dir) => (
          <PadButton key={dir} dir={dir} layout={layout} label={T.arrow[dir][locale]} disabled={!interactive && !busy} pressed={pressed === dir || state.dir === dir && state.status === 'moving'} onTap={() => steer(dir)} />
        ))}
      </div>

      {/* the endless garden: how far to the sticker, then „Gata!” (she can always keep counting) */}
      {layout.finish && (canFinish ? (
        <FinishButton box={layout.finish} label={T.finish[locale]} anchor={finishAnchor} disabled={!interactive && !busy} onTap={() => dispatchRef.current({ type: 'finish' })} />
      ) : config.endless && state.status !== 'won' && (
        <div ref={finishAnchor} className={`${css.goal} ${glass.glass}`} data-testid="crawl-goal"
          style={{ left: layout.finish.x, top: layout.finish.y, width: layout.finish.w, height: layout.finish.h }}>
          <span>{T.toGoal[locale]}</span>
          <span className={css.goalBar} role="progressbar" aria-label={T.toGoal[locale]} aria-valuemin={0} aria-valuemax={config.endless.goal} aria-valuenow={state.next}>
            <span style={{ transform: `scaleX(${state.next / config.endless.goal})` }} />
          </span>
        </div>
      ))}
    </div>
  );
}

const PETALS = ['var(--white)', 'var(--ear-pink)', 'var(--violet-300)'];
/** The garden bed's frame, in stage units around the board. */
const BED = 22;

/**
 * The endless garden grows as she counts (D-121): every five leaves a flower opens on the bed's frame, round the board
 * from its top left, so a long count leaves a garden in bloom. Decorative.
 */
function Blooms({ count, layout }: { count: number; layout: CrawlLayout }) {
  const w = layout.cols * layout.cell + 2 * BED, h = layout.rows * layout.cell + 2 * BED;
  const x0 = layout.origin.x - BED, y0 = layout.origin.y - BED;
  const per = Math.max(4, Math.floor((2 * (w + h)) / 120));
  const spots = Array.from({ length: Math.min(count, per) }, (_, i) => {
    const d = ((i * 7) % per) / per * 2 * (w + h);
    const p = d < w ? { x: d, y: 0 } : d < w + h ? { x: w, y: d - w } : d < 2 * w + h ? { x: 2 * w + h - d, y: h } : { x: 0, y: 2 * (w + h) - d };
    return { x: x0 + p.x, y: y0 + p.y, kind: i % 3 };
  });
  return <>{spots.map((s, i) => (
    <svg key={i} className={css.bloom} viewBox="-10 -10 20 20" aria-hidden="true" style={{ left: s.x - 22, top: s.y - 22 }}>
      {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cy="-4.6" rx="3" ry="4.6" fill={PETALS[s.kind]} transform={`rotate(${a})`} />)}
      <circle r="3" fill="var(--sun-400)" />
    </svg>
  ))}</>;
}

function FinishButton({ box, label, anchor, disabled, onTap }: { box: { x: number; y: number; w: number; h: number }; label: string; anchor: (el: HTMLElement | null) => void; disabled: boolean; onTap(): void }) {
  const tap = useTap(onTap, { disabled });
  return (
    <button ref={anchor} type="button" className={css.finish} data-testid="crawl-finish" data-target="primary" aria-disabled={disabled || undefined}
      style={{ left: box.x, top: box.y, width: box.w, height: box.h - 8 }} {...tap}>
      <span className={css.finishIcon} aria-hidden="true"><PowerArt kind="gift" /></span>
      <span>{label}</span>
    </button>
  );
}

function Leaf({ index, label, at, c, eaten, isNext, fresh }: { index: number; label: string; at: { x: number; y: number }; c: number; eaten: boolean; isNext: boolean; fresh?: boolean }) {
  const anchor = useAnchor(`leaf:${index}`);
  return (
    <span ref={anchor} className={css.leaf} aria-hidden="true" data-testid={`leaf-${index}`} data-eaten={eaten || undefined} data-next={isNext || undefined} data-fresh={fresh || undefined} data-cell={fresh ? `${Math.round(at.x)},${Math.round(at.y)}` : undefined}
      style={{ left: at.x + c * 0.06, top: at.y + c * 0.02, width: c * 0.88, height: c * 0.88 }}>
      <LeafArt label={label} state={isNext ? 'next' : 'later'} />
    </span>
  );
}

function Burrow({ index, first, at, c }: { index: number; first: boolean; at: { x: number; y: number }; c: number }) {
  const anchor = useAnchor(`burrow:${index}`);
  return (
    <span ref={first ? anchor : undefined} className={css.burrow} aria-hidden="true" data-testid={`burrow-${index}`} data-pair={index % 2}
      style={{ left: at.x + c * 0.08, top: at.y + c * 0.06, width: c * 0.84, height: c * 0.76 }}>
      <BurrowArt pair={index} />
    </span>
  );
}

function Bud({ index, at, c, open, label }: { index: number; at: { x: number; y: number }; c: number; open: boolean; label: string }) {
  const anchor = useAnchor(`bud:${index}`);
  return (
    <span ref={anchor} className={css.bud} aria-hidden="true" data-testid={`bud-${index}`} data-open={open || undefined}
      style={{ left: at.x + c * 0.04, top: at.y, width: c * 0.92, height: c * 0.92 }}>
      <BudArt open={open} label={label} />
    </span>
  );
}

function Bug({ index, at, c, dir, glide }: { index: number; at: { x: number; y: number }; c: number; dir: Direction; glide: number }) {
  const anchor = useAnchor(`bug:${index}`);
  return (
    <span ref={anchor} className={css.bug} aria-hidden="true" data-testid={`bug-${index}`}
      style={{ left: at.x + c * 0.08, top: at.y + c * 0.04, width: c * 0.84, height: c * 0.84, transitionDuration: `${glide}ms` }}>
      <BugArt dir={dir} />
    </span>
  );
}

function Item({ index, kind, at, c, taken, fresh }: { index: number; kind: Power | 'gift'; at: { x: number; y: number }; c: number; taken: boolean; fresh?: boolean }) {
  const anchor = useAnchor(`item:${index}`);
  return (
    <span ref={anchor} className={css.item} aria-hidden="true" data-testid={`item-${index}`} data-kind={kind} data-taken={taken || undefined} data-fresh={fresh || undefined}
      style={{ left: at.x + c * 0.14, top: at.y + c * 0.12, width: c * 0.72, height: c * 0.72 }}>
      <PowerArt kind={kind} />
    </span>
  );
}

function Meter({ kind, left }: { kind: Power; left: number }) {
  return (
    <span className={css.meter}>
      <span className={css.meterIcon}><PowerArt kind={kind} /></span>
      <span className={css.meterBar}><span style={{ transform: `scaleX(${Math.max(0, Math.min(1, left))})` }} /></span>
    </span>
  );
}

function PadButton({ dir, layout, label, disabled, pressed, onTap }: { dir: Direction; layout: CrawlLayout; label: string; disabled: boolean; pressed: boolean; onTap(): void }) {
  const tap = useTap(onTap, { disabled });
  const anchor = useAnchor(`pad:${dir}`);
  const at = padAt(layout, dir);
  const b = layout.pad.btn;
  return (
    <button ref={anchor} type="button" className={`${slab.slab} ${css.padButton}`} aria-label={label} aria-disabled={disabled || undefined} data-on={pressed || undefined}
      data-dir={dir} data-testid={`crawl-pad-${dir}`} data-target="primary" data-hit={12} onMouseDown={(e) => e.preventDefault()} style={{ left: at.x - b / 2, top: at.y - b / 2 - 4, width: b, height: b - 8 }} {...tap}>
      <ArrowArt dir={dir} />
    </button>
  );
}
