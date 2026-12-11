import { useId, type CSSProperties } from 'react';
import css from './HeroScene.module.css';

/*
 * The landing's painted glade (D-098): one SVG, day and night in the same picture. Painted art: palette tokens are
 * written as SVG attributes; motion and the day/night switch live in HeroScene.module.css. Layers move at
 * the scroll (--_p, eased 0…1: per-layer shift --_s, sideways drift --_sx, zoom --_z; the sun sets and the sky warms) and with
 * the pointer (--_mx/--_my, eased; depth --_d, the nearer the more), so the glade has depth. The hills run 240 units past both edges, so no shift ever shows their ends. Decorative only.
 * Gradients give volume (light from the top-right sun); no filters, so it stays cheap on classroom boards.
 */
const v = (n: string) => `var(${n})`;
const px = (o: Record<string, string | number>) => o as CSSProperties;

/** Deterministic pseudo-random numbers, so the stars and flowers never jump between renders. */
function rng(seed: number) { let s = seed; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
const r = rng(7);
const STARS = Array.from({ length: 46 }, () => ({ x: r() * 1600, y: r() * 430, s: 0.8 + r() * 2, d: r() * 4 }));
const FIREFLIES = Array.from({ length: 14 }, () => ({ x: 120 + r() * 1360, y: 560 + r() * 250, d: r() * 6 }));
const FLOWERS = Array.from({ length: 16 }, (_, i) => ({ x: 40 + i * 98 + r() * 50, y: 760 + r() * 110, s: 0.7 + r() * 0.5, c: ['--dir-left', '--sun-400', '--white', '--violet-300'][i % 4]!, d: r() * 3 }));

function Cloud({ x, y, s, k, cls, p }: { x: number; y: number; s: number; k: number; cls: string; p: string }) {
  return (
    <g className={cls} style={px({ '--_s': 90, '--_sx': x > 1200 ? 150 : -120, '--_d': 0.14 + k * 0.4 })}>
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        <ellipse cx="10" cy="62" rx="120" ry="14" fill={v('--violet-700')} opacity="0.12" />
        <g fill={`url(#${p}cloud)`}>
          <circle cx="-48" cy="18" r="34" /><circle cx="0" cy="0" r="48" /><circle cx="52" cy="14" r="38" /><circle cx="92" cy="30" r="26" />
          <rect x="-82" y="18" width="200" height="38" rx="19" />
        </g>
        <ellipse cx="-6" cy="-14" rx="26" ry="14" fill={v('--white')} opacity="0.7" />
      </g>
    </g>
  );
}

function Tree({ x, y, s, p }: { x: number; y: number; s: number; p: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse className={css.shade} cx="-50" cy="4" rx="78" ry="11" fill={v('--ink-900')} opacity="0.22" />
      <ellipse className={css.contact} cx="0" cy="3" rx="22" ry="5" fill={v('--ink-900')} opacity="0.35" />
      <rect x="-6" y="-40" width="12" height="44" rx="5" fill={v('--wood-600')} />
      <circle cx="-22" cy="-56" r="28" fill={`url(#${p}leaf)`} />
      <circle cx="22" cy="-58" r="30" fill={`url(#${p}leaf)`} />
      <circle cx="0" cy="-84" r="34" fill={`url(#${p}leaf)`} />
      <ellipse cx="12" cy="-98" rx="14" ry="9" fill={v('--grass-300')} opacity="0.7" />
    </g>
  );
}

function Flower({ x, y, s, c, d }: { x: number; y: number; s: number; c: string; d: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g className={css.sway} style={px({ animationDelay: `${-d}s` })}>
        <path d="M0 0 C -2 -14 2 -26 0 -38" stroke={v('--grass-700')} strokeWidth="3.5" fill="none" strokeLinecap="round" />
        <path d="M0 -14 C 8 -20 14 -18 16 -12 C 10 -10 4 -10 0 -14" fill={v('--grass-500')} />
        <g transform="translate(0 -42)">
          {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="0" cy="-8" rx="5.5" ry="8.5" fill={v(c)} transform={`rotate(${a})`} />)}
          <circle r="5.5" fill={v('--sun-600')} /><circle cx="-1.5" cy="-1.5" r="2" fill={v('--sun-100')} />
        </g>
      </g>
    </g>
  );
}



function Mushroom({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse className={css.shade} cx="-18" cy="2" rx="26" ry="5" fill={v('--ink-900')} opacity="0.22" />
      <ellipse className={css.contact} cx="0" cy="1" rx="10" ry="3" fill={v('--ink-900')} opacity="0.35" />
      <path d="M-6 0 Q-7 -16 -4 -20 H4 Q7 -16 6 0 Z" fill={v('--fur-100')} />
      <path d="M-20 -18 Q-18 -40 0 -42 Q18 -40 20 -18 Q0 -12 -20 -18 Z" fill={v('--apple-500')} />
      <path d="M-14 -30 Q-8 -38 2 -38" stroke={v('--white')} strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.5" />
      {[[-9, -26, 3.5], [5, -32, 3], [11, -22, 2.5], [-2, -20, 2]].map(([cx, cy, r], i) => <circle key={i} cx={cx} cy={cy} r={r} fill={v('--white')} />)}
    </g>
  );
}

function BerryBush({ x, y, s, p }: { x: number; y: number; s: number; p: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse className={css.shade} cx="-40" cy="4" rx="84" ry="12" fill={v('--ink-900')} opacity="0.22" />
      <ellipse className={css.contact} cx="0" cy="3" rx="46" ry="7" fill={v('--ink-900')} opacity="0.3" />
      <circle cx="-26" cy="-18" r="26" fill={`url(#${p}leaf)`} /><circle cx="22" cy="-20" r="28" fill={`url(#${p}leaf)`} /><circle cx="-2" cy="-36" r="30" fill={`url(#${p}leaf)`} />
      {([[-30, -22], [-16, -40], [8, -30], [28, -14], [18, -44], [-6, -14]] as const).map(([cx, cy], i) => (
        <g key={i}><circle cx={cx} cy={cy} r="5" fill={v('--apple-700')} /><circle cx={cx - 1.5} cy={cy - 1.5} r="1.6" fill={v('--white')} opacity="0.8" /></g>
      ))}
    </g>
  );
}

function Bird({ d, y, k }: { d: number; y: number; k: number }) {
  return (
    <g className={css.bird} style={px({ animationDelay: `${-d}s`, '--_by': `${y}px`, '--_k': k })}>
      <path className={css.wings} d="M-14 0 Q-7 -8 0 0 Q7 -8 14 0" stroke={v('--night-700')} strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.7" />
    </g>
  );
}

function Butterfly({ x, y, c, d }: { x: number; y: number; c: string; d: number }) {
  return (
    <g className={css.flutter} style={px({ animationDelay: `${-d}s` })}>
      <g transform={`translate(${x} ${y})`}>
        <g className={css.wingL} style={px({ animationDelay: `${-d}s` })}><ellipse cx="-7" cy="-4" rx="8" ry="10" fill={v(c)} /><ellipse cx="-5" cy="6" rx="5" ry="6" fill={v(c)} opacity="0.85" /></g>
        <g className={css.wingR} style={px({ animationDelay: `${-d}s` })}><ellipse cx="7" cy="-4" rx="8" ry="10" fill={v(c)} /><ellipse cx="5" cy="6" rx="5" ry="6" fill={v(c)} opacity="0.85" /></g>
        <rect x="-1.5" y="-10" width="3" height="20" rx="1.5" fill={v('--ink-900')} />
      </g>
    </g>
  );
}

/** The foreground fringe of grass blades, each swaying a little differently. */
function Blades() {
  const blades = Array.from({ length: 70 }, (_, i) => ({ x: i * 23 + ((i * 17) % 11), h: 26 + ((i * 41) % 30), lean: ((i * 13) % 9) - 4 }));
  return (
    <g fill={v('--grass-700')}>
      {blades.map((b, i) => (
        <path key={i} className={css.blade} style={px({ animationDelay: `${-(i % 7) * 0.4}s` })}
          d={`M${b.x - 3} 900 Q${b.x + b.lean} ${900 - b.h * 0.6} ${b.x + b.lean * 2} ${900 - b.h} Q${b.x + 1} ${900 - b.h * 0.5} ${b.x + 3} 900 Z`} />
      ))}
    </g>
  );
}

/** `fit`: keep the ground in view (the hero) or the middle band of sky and hills (a wide, short banner). */
export function HeroScene({ className, fit = 'bottom', clouds = true }: { className?: string; fit?: 'bottom' | 'middle'; clouds?: boolean } = {}) {
  const p = `hs${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <div className={className ? `${css.scene} ${className}` : css.scene} aria-hidden="true">
      <svg className={css.art} viewBox="0 0 1600 900" preserveAspectRatio={fit === 'middle' ? 'xMidYMid slice' : 'xMidYMax slice'} focusable="false">
        <defs>
          <linearGradient id={`${p}day`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={v('--violet-700')} /><stop offset="0.4" stopColor={v('--violet-500')} />
            <stop offset="0.66" stopColor={v('--water-600')} /><stop offset="0.84" stopColor={v('--sky-200')} /><stop offset="1" stopColor={v('--sun-100')} />
          </linearGradient>
          <linearGradient id={`${p}night`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={v('--night-900')} /><stop offset="0.5" stopColor={v('--night-700')} />
            <stop offset="0.8" stopColor={v('--violet-700')} /><stop offset="1" stopColor={v('--night-500')} />
          </linearGradient>
          <radialGradient id={`${p}sunglow`}><stop offset="0" stopColor={v('--sun-100')} stopOpacity="0.95" /><stop offset="0.35" stopColor={v('--sun-400')} stopOpacity="0.45" /><stop offset="1" stopColor={v('--sun-400')} stopOpacity="0" /></radialGradient>
          <radialGradient id={`${p}sun`} cx="0.4" cy="0.35"><stop offset="0" stopColor={v('--white')} /><stop offset="0.45" stopColor={v('--sun-100')} /><stop offset="1" stopColor={v('--sun-400')} /></radialGradient>
          <radialGradient id={`${p}moonglow`}><stop offset="0" stopColor={v('--sun-100')} stopOpacity="0.5" /><stop offset="1" stopColor={v('--sun-100')} stopOpacity="0" /></radialGradient>
          <linearGradient id={`${p}cloud`} x1="0" y1="0" x2="0" y2="1"><stop offset="0.2" stopColor={v('--white')} /><stop offset="1" stopColor={v('--violet-100')} /></linearGradient>
          <linearGradient id={`${p}far`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={v('--violet-300')} /><stop offset="1" stopColor={v('--grass-300')} /></linearGradient>
          <linearGradient id={`${p}mid`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={v('--grass-300')} /><stop offset="1" stopColor={v('--grass-500')} /></linearGradient>
          <linearGradient id={`${p}near`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={v('--grass-400')} /><stop offset="0.5" stopColor={v('--grass-500')} /><stop offset="1" stopColor={v('--leaf-500')} /></linearGradient>
          <linearGradient id={`${p}bush`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={v('--grass-500')} /><stop offset="1" stopColor={v('--grass-700')} /></linearGradient>
          <radialGradient id={`${p}leaf`} cx="0.62" cy="0.3"><stop offset="0" stopColor={v('--grass-300')} /><stop offset="0.55" stopColor={v('--grass-500')} /><stop offset="1" stopColor={v('--grass-700')} /></radialGradient>
          <linearGradient id={`${p}tint`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={v('--night-900')} stopOpacity="0" /><stop offset="0.3" stopColor={v('--night-900')} stopOpacity="0.45" /><stop offset="1" stopColor={v('--night-900')} stopOpacity="0.62" /></linearGradient>
          <radialGradient id={`${p}scrim`} cx="0.5" cy="0.5"><stop offset="0" stopColor={v('--violet-700')} stopOpacity="0.55" /><stop offset="1" stopColor={v('--violet-700')} stopOpacity="0" /></radialGradient>
          <linearGradient id={`${p}side`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1600" y2="0">
            <stop offset="0" stopColor={v('--ink-900')} stopOpacity="0.22" /><stop offset="0.5" stopColor={v('--ink-900')} stopOpacity="0" />
            <stop offset="0.8" stopColor={v('--sun-100')} stopOpacity="0" /><stop offset="1" stopColor={v('--sun-100')} stopOpacity="0.28" />
          </linearGradient>
          <radialGradient id={`${p}wash`} cx="0.78" cy="0.28" r="0.75"><stop offset="0" stopColor={v('--sun-100')} stopOpacity="0.32" /><stop offset="1" stopColor={v('--sun-100')} stopOpacity="0" /></radialGradient>
          <radialGradient id={`${p}vignette`} cx="0.55" cy="0.45" r="0.85"><stop offset="0.6" stopColor={v('--ink-900')} stopOpacity="0" /><stop offset="1" stopColor={v('--ink-900')} stopOpacity="0.35" /></radialGradient>
          <linearGradient id={`${p}dusk`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0.2" stopColor={v('--carrot-500')} stopOpacity="0" /><stop offset="0.62" stopColor={v('--carrot-500')} stopOpacity="0.55" />
            <stop offset="0.8" stopColor={v('--apple-500')} stopOpacity="0.4" />
          </linearGradient>
          <linearGradient id={`${p}dim`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={v('--violet-700')} stopOpacity="0" /><stop offset="1" stopColor={v('--violet-700')} stopOpacity="0.35" /></linearGradient>
          <mask id={`${p}crescent`}><rect width="1600" height="900" fill="white" /><circle cx="1262" cy="176" r="62" fill="black" /></mask>
        </defs>

        {/* sky */}
        <rect className={css.day} width="1600" height="900" fill={`url(#${p}day)`} />
        <rect className={css.night} width="1600" height="900" fill={`url(#${p}night)`} />
        {/* a soft scrim keeps the headline's side of the sky dark enough for white text */}
        <ellipse className={css.day} cx="380" cy="330" rx="620" ry="380" fill={`url(#${p}scrim)`} />

        {/* stars and moon (night) */}
        <g className={css.night}>
          {STARS.map((s, i) => <circle key={i} className={css.star} cx={s.x} cy={s.y} r={s.s} fill={v('--sun-100')} style={px({ animationDelay: `${-s.d}s` })} />)}
          <g className={`${css.layer} ${css.inSun}`} style={px({ '--_s': 300, '--_d': 0.08 })}>
            <circle cx="1230" cy="200" r="190" fill={`url(#${p}moonglow)`} />
            <circle cx="1230" cy="200" r="72" fill={v('--sun-100')} mask={`url(#${p}crescent)`} />
          </g>
        </g>

        {/* sun with turning rays (day) */}
        <g className={`${css.day} ${css.layer} ${css.inSun}`} style={px({ '--_s': 300, '--_d': 0.08 })}>
          <circle cx="1240" cy="250" r="380" fill={`url(#${p}sunglow)`} className={css.pulse} />
          <g className={css.rays}>
            {Array.from({ length: 12 }, (_, i) => <path key={i} d="M1240 250 L1226 -260 L1254 -260 Z" fill={v('--white')} opacity="0.07" transform={`rotate(${i * 30} 1240 250)`} />)}
          </g>
          <circle cx="1240" cy="250" r="96" fill={`url(#${p}sun)`} />
        </g>

        {/* dusk: as the page scrolls, the sun sinks and the sky warms towards the horizon */}
        <rect className={`${css.day} ${css.dusk}`} width="1600" height="900" fill={`url(#${p}dusk)`} />

        {/* birds gliding across the sky (day) */}
        <g className={css.day}>
          <Bird d={0} y={170} k={1} /><Bird d={3} y={210} k={0.8} /><Bird d={5.5} y={150} k={0.9} />
        </g>

        {/* clouds, three depths */}
        {clouds && (<>
        <g className={css.inSide} style={px({ '--_from': '-360px' })}><Cloud x={900} y={92} s={0.62} k={0.32} cls={`${css.layer} ${css.drift} ${css.slower}`} p={p} /></g>
        <g className={css.inSide} style={px({ '--_from': '420px' })}><Cloud x={1470} y={380} s={1.05} k={0.22} cls={`${css.layer} ${css.drift}`} p={p} /></g>
        <g className={css.inSide} style={px({ '--_from': '300px', '--_delay': '150ms' })}><Cloud x={1010} y={420} s={0.5} k={0.26} cls={`${css.layer} ${css.drift} ${css.slow}`} p={p} /></g>
        </>)}

        {/* far hills (atmospheric violet), mid hills with trees, the near meadow */}
        <g className={`${css.layer} ${css.inUp}`} style={px({ '--_s': 140, '--_d': 0.3, '--_from': '150px', '--_delay': '120ms' })}>
          <path d="M-240 600 C -120 570 -60 560 0 560 C 200 470 380 500 560 530 C 760 562 900 470 1100 480 C 1300 490 1450 540 1600 520 C 1700 508 1780 512 1840 520 V1020 H-240 Z" fill={`url(#${p}far)`} opacity="0.92" />
          <path d="M-240 600 C -120 570 -60 560 0 560 C 200 470 380 500 560 530 C 760 562 900 470 1100 480 C 1300 490 1450 540 1600 520 C 1700 508 1780 512 1840 520 V1020 H-240 Z" fill={`url(#${p}side)`} />
          <path d="M-240 600 C -120 570 -60 560 0 560 C 200 470 380 500 560 530 C 760 562 900 470 1100 480 C 1300 490 1450 540 1600 520 C 1700 508 1780 512 1840 520" fill="none" stroke={v('--sun-100')} strokeWidth="3" opacity="0.45" />
        </g>
        <g className={`${css.layer} ${css.inUp}`} style={px({ '--_s': 55, '--_z': 0.035, '--_d': 0.55, '--_from': '230px', '--_delay': '220ms' })}>
          {/* the mid hills cast a soft shadow on the far ones, then catch the sun on their right */}
          <path className={css.occlude} d="M-240 650 C -140 640 -60 650 0 640 C 220 580 420 600 640 620 C 880 642 1040 570 1260 585 C 1420 596 1520 620 1600 610 C 1700 602 1780 606 1840 612 V1020 H-240 Z" transform="translate(-18 -14)" fill={v('--ink-900')} opacity="0.16" />
          <path d="M-240 650 C -140 640 -60 650 0 640 C 220 580 420 600 640 620 C 880 642 1040 570 1260 585 C 1420 596 1520 620 1600 610 C 1700 602 1780 606 1840 612 V1020 H-240 Z" fill={`url(#${p}mid)`} />
          <path d="M-240 650 C -140 640 -60 650 0 640 C 220 580 420 600 640 620 C 880 642 1040 570 1260 585 C 1420 596 1520 620 1600 610 C 1700 602 1780 606 1840 612 V1020 H-240 Z" fill={`url(#${p}side)`} />
          <path d="M-240 650 C -140 640 -60 650 0 640 C 220 580 420 600 640 620 C 880 642 1040 570 1260 585 C 1420 596 1520 620 1600 610 C 1700 602 1780 606 1840 612" fill="none" stroke={v('--sun-100')} strokeWidth="3" opacity="0.4" />
          <Tree x={150} y={628} s={0.8} p={p} /><Tree x={235} y={622} s={1} p={p} /><Tree x={1470} y={612} s={0.9} p={p} /><Tree x={1545} y={616} s={0.7} p={p} /><Tree x={940} y={618} s={0.6} p={p} />
        </g>
        <g className={`${css.layer} ${css.inUp}`} style={px({ '--_s': -75, '--_z': 0.12, '--_d': 0.85, '--_from': '320px', '--_delay': '320ms' })}>
          <path className={css.occlude} d="M-240 726 C -140 724 -60 722 0 720 C 260 690 520 700 760 705 C 980 710 1080 646 1300 636 C 1460 630 1540 652 1600 662 C 1700 668 1780 670 1840 672 V1020 H-240 Z" transform="translate(-20 -16)" fill={v('--ink-900')} opacity="0.18" />
          <path d="M-240 726 C -140 724 -60 722 0 720 C 260 690 520 700 760 705 C 980 710 1080 646 1300 636 C 1460 630 1540 652 1600 662 C 1700 668 1780 670 1840 672 V1020 H-240 Z" fill={`url(#${p}near)`} />
          <path d="M-240 726 C -140 724 -60 722 0 720 C 260 690 520 700 760 705 C 980 710 1080 646 1300 636 C 1460 630 1540 652 1600 662 C 1700 668 1780 670 1840 672 V1020 H-240 Z" fill={`url(#${p}side)`} />
          <path d="M-240 726 C -140 724 -60 722 0 720 C 260 690 520 700 760 705 C 980 710 1080 646 1300 636 C 1460 630 1540 652 1600 662 C 1700 668 1780 670 1840 672" fill="none" stroke={v('--grass-300')} strokeWidth="5" opacity="0.9" />
          {/* a dirt path winding up the meadow to the friends */}
          <path d="M240 900 C 360 840 520 820 700 800 C 880 780 980 760 1140 735 C 1210 724 1260 716 1300 712 L1330 722 C 1200 744 1040 780 880 808 C 700 840 540 868 470 900 Z" fill={v('--earth-300')} opacity="0.9" />
          <path d="M300 900 C 420 852 560 836 720 816 C 900 794 1020 772 1180 742" stroke={v('--earth-500')} strokeWidth="3" fill="none" opacity="0.35" strokeDasharray="2 14" strokeLinecap="round" />
          <BerryBush x={90} y={760} s={0.9} p={p} /><BerryBush x={1530} y={735} s={0.75} p={p} />
          <Mushroom x={420} y={800} s={0.9} /><Mushroom x={455} y={810} s={0.6} /><Mushroom x={1390} y={770} s={0.7} />
          {FLOWERS.map((f, i) => <Flower key={i} {...f} />)}
          <g className={css.day}><Butterfly x={560} y={700} c="--dir-left" d={0} /><Butterfly x={1000} y={650} c="--sun-400" d={2} /></g>
        </g>
        {/* foreground bushes frame the picture */}
        <g className={`${css.layer} ${css.inUp}`} fill={`url(#${p}bush)`} style={px({ '--_s': -120, '--_z': 0.16, '--_d': 1, '--_from': '420px', '--_delay': '380ms' })}>
          <circle cx="-20" cy="900" r="150" /><circle cx="110" cy="960" r="130" /><circle cx="1620" cy="890" r="160" /><circle cx="1500" cy="960" r="120" />
        </g>
        <Blades />

        <rect className={`${css.day} ${css.dim}`} y="400" width="1600" height="500" fill={`url(#${p}dim)`} />

        {/* light: a warm wash from the sun over everything, and darker corners for depth */}
        <rect className={css.day} width="1600" height="900" fill={`url(#${p}wash)`} />
        <rect width="1600" height="900" fill={`url(#${p}vignette)`} />

        {/* night: everything below the sky dims; fireflies drift */}
        <rect className={css.night} y="300" width="1600" height="600" fill={`url(#${p}tint)`} />
        <g className={css.night}>
          {FIREFLIES.map((f, i) => (
            <g key={i} className={css.firefly} style={px({ animationDelay: `${-f.d}s` })}>
              <circle cx={f.x} cy={f.y} r="10" fill={v('--sun-400')} opacity="0.25" /><circle cx={f.x} cy={f.y} r="3.5" fill={v('--sun-100')} />
            </g>
          ))}
        </g>
      </svg>
    </div>
  );
}
