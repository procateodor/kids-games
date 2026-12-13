import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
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
import type { CrawlConfig } from '../schema';
import { describe } from '../logic/describe';
import { currentLeaf } from '../logic/reducer';
import { MAX_HEARTS, RAINBOW_STEPS, SLOW_STEPS, stepMs, type CrawlAction, type CrawlEvent, type CrawlState, type Direction, type Item as GardenItem, type Power } from '../logic/types';
import { crawlDirector, type CrawlCtx } from './director';
import { cellXY, layoutFor, padAt, type CrawlLayout } from './layout';
import { ArrowArt, HeadArt, LeafArt, PowerArt, RockArt, SegmentArt, TileArt } from './art';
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
  press: { ro: 'Apasă o săgeată!', en: 'Press an arrow!' },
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
} satisfies Record<string, unknown>;

/** „Grădina Ilincăi”: the garden board, Ilinca, the leaves and power-ups, the status plate and the D-pad. */
export function Scene({ level, state, interactive, busy, dispatch, registerDirector }: Props) {
  const config = level.config;
  const layout = useMemo(() => layoutFor(config), [config]);
  const { locale } = useLocale();
  const env = useDirectorEnv();
  const audioApi = useAudio();
  const stage = useStage();
  const c = layout.cell;
  const [mood, setMood] = useState<'oops' | 'cheer' | null>(null);
  const [toast, setToast] = useState<{ power?: Power; gift?: boolean; milestone?: string; n: number } | null>(null);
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

  const boardAnchor = useAnchor('board');
  const actorAnchor = useAnchor('actor');
  const hudAnchor = useAnchor('hud');
  const next = currentLeaf(state, config);
  const finishAnchor = useAnchor('finish');
  const canFinish = !!config.endless && state.next >= config.endless.goal && state.status !== 'won';
  const rainbow = state.rainbow > 0;
  const waiting = state.status === 'ready' || state.status === 'stopped';
  const glide = env.reduced ? 0 : Math.round(ms * 0.92);
  const segStyle = (i: number): CSSProperties => {
    const p = cellXY(layout, state.body[i]!);
    const shrink = i === 0 ? 0 : Math.min(0.24, 0.06 + i * 0.012);
    return { left: p.x + c * shrink / 2, top: p.y + c * shrink / 2, width: c * (1 - shrink), height: c * (1 - shrink), zIndex: 40 - Math.min(i, 30), transitionDuration: `${glide}ms` };
  };

  return (
    <div className={css.scene} data-shaking={shaking % 2 ? 'a' : shaking ? 'b' : undefined}>
      <GladeScene time={gladeTime(config.theme)} scale={stage.scale} />
      {/* the board */}
      <div ref={boardAnchor} className={css.board} role="img" aria-label={describe(state, config, locale)} data-testid="garden"
        style={{ left: layout.origin.x - 16, top: layout.origin.y - 16, width: layout.cols * c + 32, height: layout.rows * c + 32 }} />
      {Array.from({ length: config.rows }, (_, row) => Array.from({ length: config.cols }, (_, col) => (
        <span key={`${col},${row}`} className={css.tile} aria-hidden="true" style={{ left: layout.origin.x + col * c, top: layout.origin.y + row * c, width: c, height: c }}>
          <TileArt alt={(col + row) % 2 === 1} />
        </span>
      )))}
      {config.rocks.map((r) => {
        const p = cellXY(layout, r);
        return <span key={`r${r.col},${r.row}`} className={css.thing} aria-hidden="true" style={{ left: p.x, top: p.y, width: c, height: c }}><RockArt /></span>;
      })}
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
          style={{ left: cellXY(layout, state.body[0]!).x + c / 2, top: cellXY(layout, state.body[0]!).y - 12 }}>{T.press[locale]}</span>
      )}

      {/* the status plate */}
      <div ref={hudAnchor} className={`${css.hud} ${glass.glass} ${glass.plate}`} style={{ left: layout.hud.x, top: layout.hud.y, width: layout.hud.w, height: layout.hud.h }} data-testid="crawl-hud">
        <div className={css.hudNext}>
          <span className={css.hudLabel}>{next ? T.next[locale] : T.done[locale]}</span>
          <span className={css.hudLeaf}>{next ? <LeafArt label={next.label} state="next" /> : <PowerArt kind="heart" />}</span>
        </div>
        <div className={css.hudRight}>
          <span className={css.hudLabel}>{T.hearts[locale]}</span>
          <span className={css.hearts} role="img" aria-label={`${T.hearts[locale]}: ${state.hearts}`}>
            {Array.from({ length: MAX_HEARTS }, (_, i) => <span key={i} className={css.heart} data-on={i < state.hearts || undefined}><PowerArt kind="heart" /></span>)}
          </span>
          <span className={css.powers} aria-hidden="true">
            {state.slow > 0 && <Meter kind="snail" left={state.slow / SLOW_STEPS} />}
            {rainbow && <Meter kind="rainbow" left={state.rainbow / RAINBOW_STEPS} />}
          </span>
        </div>
      </div>
      {toast && (
        <div key={toast.n} className={`${css.toast} ${glass.glass}`} role="status" data-milestone={toast.milestone ? true : undefined}
          style={{ left: layout.toast.x, top: layout.toast.y, width: layout.toast.w }}>
          <span className={css.toastIcon}>{toast.milestone ? <LeafArt label={toast.milestone} state="next" /> : <PowerArt kind={toast.power!} />}</span>
          <span>{toast.milestone ? `${T.milestone[locale]} ${toast.milestone}! ${T.keepGoing[locale]}` : `${toast.gift ? `${T.gift[locale]} ` : ''}${T.power[toast.power!][locale]}`}</span>
        </div>
      )}

      {/* the D-pad */}
      <div role="group" aria-label={T.pad[locale]} data-testid="crawl-pad" className={css.padGroup}>
        <span className={`${css.padPlate} ${glass.glass} ${glass.plate}`} aria-hidden="true"
          style={{ left: layout.pad.x - layout.pad.step - layout.pad.btn / 2 - 20, top: layout.pad.y - layout.pad.btn / 2 - 20, width: 2 * layout.pad.step + layout.pad.btn + 40, height: layout.pad.btn + 40 }} />
        <span className={`${css.padPlate} ${glass.glass} ${glass.plate}`} aria-hidden="true"
          style={{ left: layout.pad.x - layout.pad.btn / 2 - 20, top: layout.pad.y - layout.pad.step - layout.pad.btn / 2 - 20, width: layout.pad.btn + 40, height: 2 * layout.pad.step + layout.pad.btn + 40 }} />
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
    <button ref={anchor} type="button" className={css.padButton} aria-label={label} aria-disabled={disabled || undefined} data-on={pressed || undefined}
      data-testid={`crawl-pad-${dir}`} data-target="primary" data-hit={12} style={{ left: at.x - b / 2, top: at.y - b / 2, width: b, height: b }} {...tap}>
      <ArrowArt dir={dir} />
    </button>
  );
}
