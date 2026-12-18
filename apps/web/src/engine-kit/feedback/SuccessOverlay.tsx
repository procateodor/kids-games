import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { motion, type Easing } from 'motion/react';
import type { IconName } from '@/ui/icons/Icon';
import { Icon } from '@/ui/icons/Icon';
import { EASE, SPRING } from '@/design/motion-tokens';
import { CharacterRenderer } from '../characters/CharacterRenderer';
import { StageButton } from '../hud/StageButton';
import { useAnchorRect } from '../anchors/AnchorRegistry';
import css from './SuccessOverlay.module.css';

export interface OverlayAction { label: string; icon: IconName; onSelect(): void }
export interface SuccessOverlayProps {
  variant: 'level' | 'level-replay' | 'band' | 'game';
  title: string; caption: string;
  sticker?: string;
  /** The sticker art (ui/Sticker); without it a star on sun stands in. */
  renderSticker?(id: string, size: number): React.ReactNode;
  /** The stickers that swing onto the line: the band's (band) or the whole game's (game). */
  bandStickers?: string[];
  primary: OverlayAction; secondary: OverlayAction;
  /** A third, quiet action („Vezi albumul” when a band is complete). */
  tertiary?: OverlayAction;
  /** The friends who cheer on the line's ends (band) or beside the panel (game). */
  mascots?: string[];
  /** Reduced motion: everything fades in (160) and out (120), in place (doc 08 §9.2). */
  reduced?: boolean;
  /** Called when the first-time sticker lands, for `sfx.sticker`. */
  onStickerLanded?(): void;
  /** Where the level's stone is in the HUD (stage units, with its size): the primary action sends the sticker there. */
  stone?(): { x: number; y: number; size: number } | null;
  /** Solved with no retry and no hint: a gold ring and a small sparkle burst on the sticker (games design: „perfect”). */
  shiny?: boolean;
  /** Called once when an action starts the closing, before its `onSelect` (the host blocks its own keys meanwhile). */
  onLeave?(): void;
}

const S = 150;
const PANEL = { level: { w: 720, h: 460 }, band: { w: 1120, h: 440 } };
const SPARKS = Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 4);
/** The buttons' room at the bottom of the page: they sit on it, never on the scene (it can be busy, e.g. a program bar). */
const TRAY = 156;

/** A wooden clothes peg, 20 × 46, its jaws at the bottom. */
function Peg() {
  return (
    <svg viewBox="0 0 20 46" width="20" height="46" aria-hidden="true">
      <path d="M3 2 Q3 0 5 0 H9 V44 Q9 46 7 46 H5 Q3 46 3 44 Z" fill="var(--wood-400)" stroke="var(--wood-800)" strokeWidth="1.4" />
      <path d="M11 0 H15 Q17 0 17 2 V44 Q17 46 15 46 H13 Q11 46 11 44 Z" fill="var(--wood-400)" stroke="var(--wood-800)" strokeWidth="1.4" />
      <rect x="0.5" y="16" width="19" height="7" rx="2.5" fill="var(--stone-500)" />
      <path d="M2 18.5 H18" stroke="var(--stone-300)" strokeWidth="1.2" />
    </svg>
  );
}

/** The washing line between two points, sagging by `sag`, with a pale cord over its shadow. Returns the curve too. */
function lineAt(x1: number, x2: number, y: number, sag: number) {
  const d = `M${x1} ${y} Q${(x1 + x2) / 2} ${y + sag * 2} ${x2} ${y}`;
  /** The cord's height at x (the quadratic's y for its t). */
  const at = (x: number) => { const t = (x - x1) / (x2 - x1); return y + 2 * sag * 2 * t * (1 - t) / 1; };
  const draw = (
    <g fill="none" strokeLinecap="round">
      <path d={d} stroke="rgba(27,24,56,0.3)" strokeWidth="7" transform="translate(0 4)" />
      <path d={d} className={css.cord} strokeWidth="4" />
    </g>
  );
  return { draw, at };
}

/**
 * The level-end celebration (D-102, app plan §3), from the moment it appears (T): the scene stays bright around the
 * friend under a soft vignette, a „sticker page” opens beside the friend (a band with a washing line, „Bravo!”), the
 * sticker flies from the friend onto a peg (T + 250 → T + 770, sparks), the caption follows (T + 700), then „Mai
 * departe” (T + 800, takes focus) and „Din nou” (T + 880). It never leaves by itself; nothing counts and nothing
 * counts down (doc 12 §C.9). „Mai departe” sends the sticker into its stone in the HUD as the page drops.
 * Variants: a replay shows the sticker already pegged; a band hangs the band's stickers between the two friends; the
 * game's end strings every sticker across the sky. Reduced motion: still, complete frames that fade.
 */
export function SuccessOverlay(p: SuccessOverlayProps) {
  const primary = useRef<HTMLButtonElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const [closing, setClosing] = useState<null | 'fade' | 'home'>(null);
  const [flying, setFlying] = useState(false);
  const [landed, setLanded] = useState(false);
  const reduced = !!p.reduced;
  const single = p.variant === 'level' || p.variant === 'level-replay';
  const fly = p.variant === 'level' && !reduced;
  const mascot = useAnchorRect(single ? 'mascot' : null);
  const from = useRef<{ x: number; y: number } | null>(null);
  const home = useRef<{ x: number; y: number; size: number } | null>(null);

  // The page is centred on the stage at every viewport (a page beside the friend ended up pinned to an edge on
  // portrait tablets); the vignette still keeps the friend bright.
  const known = !!mascot;
  const geo = useMemo(() => {
    if (p.variant === 'game') return { panel: { x: 420, y: 340, w: 760, h: 200 }, focus: { x: 800, y: 470 } };
    const size = single ? PANEL.level : PANEL.band;
    const panel = { x: 800 - size.w / 2, y: 96, w: size.w, h: size.h };
    return { panel, focus: mascot ? { x: mascot.x + mascot.width / 2, y: mascot.y + mascot.height / 2 } : { x: 800, y: 600 } };
  }, [p.variant, known]); // eslint-disable-line react-hooks/exhaustive-deps
  const { panel } = geo;
  const rest = { x: panel.x + panel.w / 2 - S / 2, y: panel.y + 92 };

  useEffect(() => {
    // The dialog takes focus when it appears (a screen reader reads it; Tab reaches „Mai departe” first), never a button
    // on its own: no ring shows unasked (D-122). Unless focus is already inside the dialog.
    const focusPrimary = () => { if (!layer.current?.contains(document.activeElement)) layer.current?.focus({ preventScroll: true }); };
    const timers = [setTimeout(() => setFlying(true), 250), setTimeout(focusPrimary, 800)];
    if (fly) timers.push(setTimeout(() => { setLanded(true); p.onStickerLanded?.(); }, 250 + 520));
    return () => timers.forEach(clearTimeout);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (flying && !from.current) from.current = mascot ? { x: mascot.x + mascot.width / 2, y: mascot.y + mascot.height / 3 } : { x: 300, y: 600 };
  const dx = (from.current?.x ?? rest.x + S / 2) - (rest.x + S / 2);
  const dy = (from.current?.y ?? rest.y + S / 2) - (rest.y + S / 2);

  /** Closing: „Mai departe” drops the page (160) and shrinks the sticker into its stone (300); the rest fade (140). */
  const leaving = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const leave = (a: OverlayAction, toStone = false) => () => {
    if (leaving.current !== undefined) return;
    const target = toStone && single && !reduced ? p.stone?.() ?? null : null;
    home.current = target;
    setClosing(target ? 'home' : 'fade');
    p.onLeave?.();
    leaving.current = setTimeout(a.onSelect, target ? 320 : reduced ? 120 : 160);
  };
  const leaveRef = useRef(leave);
  leaveRef.current = leave;
  useEffect(() => () => clearTimeout(leaving.current), []);

  // Key N is „Mai departe” (doc 05 §8.4), through the same closing; Tab stays in the dialog (the scene and the HUD
  // under it are inert, GameHost), and focus that lands outside it comes back.
  useEffect(() => {
    const el = layer.current!;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key.toLowerCase() === 'n' && !e.repeat) leaveRef.current(p.primary, true)();
      else if (e.key === 'Tab') {
        const stops = [...el.querySelectorAll<HTMLElement>('button:not([disabled])')];
        if (!stops.length) return;
        const at = stops.indexOf(document.activeElement as HTMLElement);
        e.preventDefault();
        // from the dialog itself (as it opens, D-122) the first Tab goes to „Mai departe”, the action it suggests
        if (at < 0 && primary.current && !e.shiftKey) { primary.current.focus(); return; }
        const next = e.shiftKey ? (at <= 0 ? stops.length - 1 : at - 1) : (at === stops.length - 1 ? 0 : at + 1);
        stops[next]!.focus();
      }
    };
    const onFocus = (e: FocusEvent) => { if (e.target instanceof Node && !el.contains(e.target)) el.focus({ preventScroll: true }); };
    window.addEventListener('keydown', onKey);
    document.addEventListener('focusin', onFocus);
    return () => { window.removeEventListener('keydown', onKey); document.removeEventListener('focusin', onFocus); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const sticker = (id: string, size: number) => p.renderSticker?.(id, size) ?? <span className={css.star} style={{ width: size, height: size }}><Icon name="star" size={size * 0.5} /></span>;
  const fadeIn = { duration: 0.16, ease: 'linear' as const };
  const panelIn = reduced ? { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: fadeIn }
    : { initial: { opacity: 0, scale: 0.86, y: 40 }, animate: { opacity: 1, scale: 1, y: 0 }, transition: SPRING.pop };
  const panelOut = reduced ? { opacity: 0, transition: { duration: 0.12 } }
    : closing === 'home' ? { opacity: 0, y: 70, transition: { duration: 0.16, ease: EASE.in } } : { opacity: 0, scale: 0.96, transition: { duration: 0.14, ease: EASE.in } };

  // --- the line and what hangs on it
  const band = p.bandStickers ?? [];
  let line: ReactNode = null;
  let hung: ReactNode = null;
  if (single) {
    const l = lineAt(40, panel.w - 40, 62, 14);
    line = <svg className={css.line} viewBox={`0 0 ${panel.w} 240`} aria-hidden="true">{posts(panel.w)}{l.draw}</svg>;
  } else {
    const game = p.variant === 'game';
    const x1 = game ? 40 : 180;
    const x2 = game ? 1560 : panel.w - 180;
    const y = game ? 156 : 92;
    const l = lineAt(x1, x2, y, game ? 18 : 12);
    const n = Math.max(1, band.length);
    const gap = (x2 - x1) / n;
    const size = Math.min(game ? 92 : 124, gap - 10);
    line = game
      ? <svg className={css.sky} viewBox="0 0 1600 300" aria-hidden="true">{l.draw}</svg>
      : <svg className={css.line} viewBox={`0 0 ${panel.w} 240`} aria-hidden="true">{l.draw}</svg>;
    const ox = game ? 0 : panel.x;
    const oy = game ? 0 : panel.y;
    hung = band.map((id, i) => {
      const cx = x1 + gap * (i + 0.5);
      const py = l.at(cx);
      return (
        <div key={i} className={css.hang} style={{ left: ox + cx - size / 2, top: oy + py + 8, width: size }}>
          <motion.div className={css.swing} initial={reduced ? { opacity: 0 } : { opacity: 0, rotate: -50, y: -60 }}
            animate={reduced ? { opacity: 1 } : { opacity: 1, rotate: [-50, 14, -6, 2, 0], y: 0 }}
            transition={reduced ? { ...fadeIn, delay: 0.25 } : { duration: 1.1, delay: 0.25 + i * 0.08, ease: 'easeOut', y: { duration: 0.3, delay: 0.25 + i * 0.08, ease: EASE.out } }}>
            {sticker(id, size)}
          </motion.div>
          <motion.span className={css.peg} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.12, delay: reduced ? 0.25 : 0.35 + i * 0.08 }}><Peg /></motion.span>
        </div>
      );
    });
  }

  const out = closing ? { opacity: 0, transition: { duration: closing === 'home' ? 0.12 : 0.14 } } : undefined;
  const buttonsY = panel.y + panel.h + 8;
  const bx = panel.x + panel.w / 2;
  const row = p.tertiary ? [bx - 492, bx - 180, bx + 84] : [bx - 312, bx - 48];

  return (
    <div ref={layer} className={css.scrim} role="dialog" aria-modal="true" aria-labelledby="success-title" tabIndex={-1} data-testid="success-overlay" data-variant={p.variant} data-shiny={p.shiny || undefined}
      data-closing={closing || undefined} data-reduced={reduced || undefined}
      style={{ '--_fx': `${Math.round(geo.focus.x)}px`, '--_fy': `${Math.round(geo.focus.y)}px` } as React.CSSProperties}>
      {p.variant === 'game' && (
        <motion.div className={css.finale} initial={{ opacity: 0 }} animate={closing ? { opacity: 0 } : { opacity: 1 }} transition={{ duration: reduced ? 0.16 : 0.3 }}>
          {/* the finale glade: a hill rises in front of the level, the friends stand on it, the line crosses the sky */}
          <svg className={css.glade} viewBox="0 0 1600 360" preserveAspectRatio="none" aria-hidden="true">
            <path d="M-20 120 C 300 40 620 70 900 92 C 1180 114 1400 60 1620 80 V360 H-20 Z" fill="var(--scene-hill-far)" />
            <path d="M-20 190 C 280 120 640 132 960 160 C 1240 184 1440 140 1620 150 V360 H-20 Z" fill="var(--scene-hill-near)" />
            <path d="M-20 190 C 280 120 640 132 960 160 C 1240 184 1440 140 1620 150" fill="none" stroke="var(--highlight)" strokeWidth="6" />
          </svg>
          {line}
        </motion.div>
      )}
      <motion.div className={css.panel} data-kind={single ? 'level' : p.variant} style={{ left: panel.x, top: panel.y, width: panel.w, height: panel.h + TRAY }}
        {...panelIn} {...(closing ? { animate: panelOut } : {})}>
        {p.variant !== 'game' && <div className={css.band}><Twinkles w={panel.w} />{line}</div>}
        {p.variant === 'band' && p.mascots?.slice(0, 2).map((m, i) => (
          <span key={m} className={css.friend} data-side={i ? 'right' : 'left'}>
            <CharacterRenderer character={m} size={168} pose="cheer" facing={i ? 'left' : 'right'} />
          </span>
        ))}
        <h2 id="success-title" className={css.title}>{p.title}</h2>
        <motion.p className={css.caption} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: reduced ? 0.16 : 0.24, delay: reduced ? 0 : 0.7 }}>{p.caption}</motion.p>
      </motion.div>
      {p.variant === 'game' && p.mascots?.slice(0, 2).map((m, i) => (
        <motion.span key={m} className={css.finaleFriend} style={{ left: i ? 1210 : 140 }} initial={{ opacity: 0, y: reduced ? 0 : 40 }}
          animate={closing ? { opacity: 0 } : { opacity: 1, y: 0 }} transition={reduced ? fadeIn : { ...SPRING.pop, delay: 0.15 + i * 0.1 }}>
          <CharacterRenderer character={m} size={250} pose="cheer" facing={i ? 'left' : 'right'} />
        </motion.span>
      ))}
      {hung && <motion.div className={css.hungLayer} animate={out}>{hung}</motion.div>}
      {single && p.sticker && (flying || !fly) && (
        <StickerOnLine rest={rest} fly={fly} reduced={reduced} dx={dx} dy={dy} landed={landed} closing={closing} home={home.current} shiny={!!p.shiny}>
          {sticker(p.sticker, S)}
        </StickerOnLine>
      )}
      {p.tertiary && (
        <StageButton target="primary" rect={{ x: row[0]!, y: buttonsY + 4, w: 288, h: 112 }} variant="quiet" icon={p.tertiary.icon} iconSize={40}
          label={p.tertiary.label} onTap={leave(p.tertiary)} data-testid="success-tertiary" className={`${css.button} ${css.third}`} />
      )}
      <StageButton target="primary" rect={{ x: row[p.tertiary ? 1 : 0]!, y: buttonsY + 4, w: 240, h: 112 }} variant="quiet" icon={p.secondary.icon} iconSize={40}
        label={p.secondary.label} onTap={leave(p.secondary)} data-testid="success-secondary" className={css.button} />
      <StageButton ref={primary} target="primary" rect={{ x: row[p.tertiary ? 2 : 1]!, y: buttonsY, w: 360, h: 120 }} variant="violet" icon={p.primary.icon} iconSize={48} iconEnd
        label={p.primary.label} onTap={leave(p.primary, true)} data-testid="success-primary" className={css.primaryButton} />
    </div>
  );
}

const STAR = 'M0 -10 L2.4 -2.4 L10 0 L2.4 2.4 L0 10 L-2.4 2.4 L-10 0 L-2.4 -2.4 Z';
/** A few small stars on the band's evening sky (decorative, still). */
function Twinkles({ w }: { w: number }) {
  return (
    <svg className={`${css.line} ${css.twinkles}`} viewBox={`0 0 ${w} 240`} aria-hidden="true">
      {[[0.1, 150, 1], [0.2, 196, 0.6], [0.3, 120, 0.8], [0.72, 128, 0.9], [0.82, 186, 0.6], [0.9, 146, 1.1], [0.62, 206, 0.5], [0.4, 214, 0.55]].map(([fx, y, k], i) => (
        <path key={i} d={STAR} transform={`translate(${fx! * w} ${y}) scale(${k})`} fill="var(--sun-100)" opacity={0.55 + (i % 3) * 0.15} />
      ))}
    </svg>
  );
}

/** The two posts that hold a level's line, at the band's ends. */
function posts(w: number) {
  return (
    <g aria-hidden="true">
      {[30, w - 42].map((x) => (
        <g key={x}><rect x={x} y="48" width="12" height="200" rx="5" fill="var(--wood-600)" /><rect x={x - 3} y="44" width="18" height="10" rx="4" fill="var(--wood-800)" /></g>
      ))}
    </g>
  );
}

/** The level's sticker: it flies from the friend, swings on its peg, and later shrinks into its stone. */
function StickerOnLine({ rest, fly, reduced, dx, dy, landed, closing, home, shiny, children }: {
  rest: { x: number; y: number }; fly: boolean; reduced: boolean; dx: number; dy: number; landed: boolean; shiny: boolean;
  closing: null | 'fade' | 'home'; home: { x: number; y: number; size: number } | null; children: ReactNode;
}) {
  const flight = fly
    ? { initial: { x: dx, y: dy, scale: 0.3, opacity: 1 }, animate: { x: [dx, dx / 2, 0, 0], y: [dy, Math.min(dy, 0) / 2 - 140, 0, 0], scale: [0.3, 0.8, 1.06, 1] },
        transition: { duration: 0.52, times: [0, 0.42, 0.82, 1], ease: [EASE.out, EASE.out, 'easeOut'] as Easing[] } }
    : { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: reduced ? 0.16 : 0.24, delay: reduced ? 0 : 0.1 } };
  const leaving = closing === 'home' && home
    ? { animate: { x: home.x - (rest.x + S / 2), y: home.y - (rest.y + S / 2), scale: home.size / S, opacity: 0.9 }, transition: { duration: 0.3, ease: EASE.inOut } }
    : closing ? { animate: { opacity: 0 }, transition: { duration: 0.12 } } : {};
  const swing = !reduced && (landed || !fly);
  return (
    <>
      <motion.div className={css.hang} data-testid="success-sticker" style={{ left: rest.x, top: rest.y, width: S }} {...flight} {...leaving}>
        <motion.div className={css.swing} animate={swing && !closing ? { rotate: fly ? [-10, 6, -3, 1, 0] : [4, -2, 0] } : undefined}
          transition={{ duration: fly ? 1.4 : 0.9, ease: 'easeOut' }}>
          {shiny ? (
            <span className={css.shiny} data-testid="success-shiny">
              {children}
              <span className={css.shine} aria-hidden="true" />
              {SPARKS.map((a, i) => <span key={i} className={css.burst} aria-hidden="true" style={{ '--_a': `${(a * 180) / Math.PI + 22.5}deg` } as React.CSSProperties} />)}
            </span>
          ) : children}
        </motion.div>
        {landed && !closing && SPARKS.map((a, i) => (
          <motion.span key={i} className={css.spark} aria-hidden="true" initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
            animate={{ x: Math.cos(a) * 130, y: Math.sin(a) * 130, scale: 0, opacity: 0 }} transition={{ duration: 0.5, ease: EASE.out }} />
        ))}
      </motion.div>
      {(landed || !fly) && (
        <motion.span className={css.peg} style={{ left: rest.x + S / 2 - 10, top: rest.y - 30 }}
          initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 1.6, y: -16 }} animate={closing ? { opacity: 0 } : { opacity: 1, scale: 1, y: 0 }}
          transition={reduced ? { duration: 0.16 } : { duration: 0.18, ease: EASE.out }}>
          <Peg />
        </motion.span>
      )}
    </>
  );
}
