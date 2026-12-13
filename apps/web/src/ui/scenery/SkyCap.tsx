import { useId, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import clsx from 'clsx';
import { setCap } from './capStore';
import { useInView } from './motion';
import css from './SkyCap.module.css';

/*
 * The painted strip at the top of every shell screen (D-102, app plan §1.3): the landing's sky behind the header and the
 * page title, two soft hills and the landing's hedge as its lower edge, from which the page surface continues. Day and
 * night are the same drawing: the sky and hills take the `scene-*` tokens, so the colour theme repaints them; only the
 * sun and the moon swap. The contrast theme and forced colours drop the scenery and keep a plain white strip.
 * Motion: the clouds drift and, at night, the stars twinkle (two loops, composited, only while the cap is on screen);
 * reduced motion keeps the still frame. Painted colours are palette tokens written inline (SVG attributes).
 */
export type CapVariant = 'library' | 'details' | 'album' | 'progress' | 'night';

const v = (n: string) => `var(${n})`;
const px = (o: Record<string, string | number | undefined>) => o as CSSProperties;

const FAR = 'M0 96 C 180 54 360 52 560 76 C 760 100 920 48 1120 46 C 1280 44 1380 66 1440 62 V200 H0 Z';
const NEAR = 'M0 132 C 200 104 400 108 640 124 C 880 140 1040 102 1240 104 C 1340 105 1400 116 1440 114 V200 H0 Z';
const NEAR_CREST = 'M0 132 C 200 104 400 108 640 124 C 880 140 1040 102 1240 104 C 1340 105 1400 116 1440 114';
// The landing hero's hedge (Hero.tsx): two rows of round bushes and the leaf lights on the front row.
const BUSHES = [
  ['M0 120 V70 Q48 22 97 70 Q144 22 191 70 Q240 20 289 70 Q331 30 374 70 Q421 20 469 70 Q518 16 568 70 Q609 31 651 70 Q695 22 740 70 Q781 32 822 70 Q873 19 924 70 Q964 16 1005 70 Q1051 17 1097 70 Q1147 22 1197 70 Q1247 17 1297 70 Q1346 31 1396 70 Q1418 36 1440 70 V120 Z', '--grass-700'],
  ['M0 120 V84 Q30 60 61 84 Q94 61 127 84 Q166 55 206 84 Q248 62 290 84 Q325 48 360 84 Q399 48 438 84 Q476 56 514 84 Q554 55 594 84 Q631 53 669 84 Q709 62 750 84 Q787 60 824 84 Q860 54 897 84 Q928 45 959 84 Q994 54 1029 84 Q1067 55 1105 84 Q1135 53 1165 84 Q1204 60 1243 84 Q1279 59 1315 84 Q1349 59 1384 84 Q1412 50 1440 84 V120 Z', '--grass-500'],
] as const;
const LIGHTS = ([[34, 77, 6], [178, 65, 8], [241, 60, 7], [299, 62, 9], [388, 61, 11], [437, 62, 6], [528, 56, 12], [606, 68, 6], [785, 59, 9],
  [861, 62, 6], [952, 71, 7], [1065, 61, 11], [1176, 60, 12], [1250, 63, 11], [1382, 64, 8]] as const)
  .map(([x, y, r]) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`).join('');
const GROUND = 'M0 120 V100 C 240 86 480 84 720 96 C 960 108 1200 106 1440 92 V120 Z';
const LIP = 'M0 60 V34 C 300 6 620 0 900 8 C 1120 14 1300 26 1440 36 V60 Z';
// (x %, y %, size px): small four-point stars in the upper sky
const STARS = [[6, 34, 9], [14, 62, 6], [23, 28, 7], [31, 50, 10], [42, 22, 6], [51, 44, 8], [58, 26, 6], [67, 54, 9], [74, 30, 7], [83, 48, 6], [91, 24, 9], [96, 58, 7]] as const;
const STAR = 'M0 -9 L2.2 -2.2 L9 0 L2.2 2.2 L0 9 L-2.2 2.2 L-9 0 L-2.2 -2.2 Z';
// The adult gate's night cap keeps its night in every colour theme (palette, inline).
const NIGHT = { '--_s1': v('--night-900'), '--_s2': v('--night-700'), '--_s3': v('--violet-700'), '--_far': v('--night-700'), '--_near': v('--night-600') };

function Cloud({ className, style }: { className: string | undefined; style?: CSSProperties }) {
  return (
    <span className={className} style={style}>
      <svg viewBox="0 0 120 50" focusable="false">
        <path d="M14 46 C 2 46 2 30 14 30 C 14 18 30 14 38 22 C 42 8 64 4 72 18 C 80 10 98 14 98 28 C 112 26 118 46 104 46 Z" fill={v('--white')} />
        <path d="M14 46 C 6 46 4 40 8 36 C 30 42 80 42 112 38 C 114 42 110 46 104 46 Z" fill={v('--sky-200')} opacity="0.7" />
      </svg>
    </span>
  );
}

export interface SkyCapProps {
  variant?: CapVariant;
  /** A screen's own picture on the hills (mascots peeking over the hedge, a signpost): behind the hedge's front row. */
  decor?: ReactNode;
  /** The title block: it sits on the sky, between the header and the hills. */
  children?: ReactNode;
  className?: string;
}

export function SkyCap({ variant = 'library', decor, children, className }: SkyCapProps) {
  const sentinel = useRef<HTMLSpanElement>(null);
  const [liveRef, live] = useInView<HTMLDivElement>({ live: true, margin: '0px' });
  const hills = variant !== 'progress';
  const g = `cap${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  // The header sits over the cap until the cap's hills reach the header's lower edge (the sentinel sits one header
  // height above them, so it leaves the screen at that moment).
  useLayoutEffect(() => {
    const el = sentinel.current;
    setCap({ present: true, over: true });
    if (!el || typeof IntersectionObserver === 'undefined') return () => setCap({ present: false, over: false });
    const io = new IntersectionObserver(([e]) => {
      if (e) setCap({ present: true, over: e.isIntersecting || e.boundingClientRect.top > 0 });
    });
    io.observe(el);
    return () => { io.disconnect(); setCap({ present: false, over: false }); };
  }, []);

  return (
    <div ref={liveRef} className={clsx(css.cap, className)} data-variant={variant} data-live={live || undefined} data-on-scene=""
      style={variant === 'night' ? px(NIGHT) : undefined}>
      <div className={css.scenery} aria-hidden="true">
        <span className={css.wash} />
        {variant !== 'night' && (
          <span className={css.sun}>
            <svg viewBox="-60 -60 120 120" focusable="false">
              <defs>
                <radialGradient id={`${g}g`}><stop offset="0.35" stopColor={v('--sun-100')} stopOpacity="0.9" /><stop offset="1" stopColor={v('--sun-100')} stopOpacity="0" /></radialGradient>
                <radialGradient id={`${g}d`} cx="0.38" cy="0.36" r="0.7"><stop offset="0" stopColor={v('--sun-100')} /><stop offset="0.7" stopColor={v('--sun-400')} /><stop offset="1" stopColor={v('--sun-600')} /></radialGradient>
              </defs>
              <circle r="60" fill={`url(#${g}g)`} />
              <circle r="26" fill={`url(#${g}d)`} />
            </svg>
          </span>
        )}
        <span className={css.moon}>
          <svg viewBox="-40 -40 80 80" focusable="false">
            <circle r="38" fill={v('--sun-100')} opacity="0.12" />
            <path d="M8 -22 A 22 22 0 1 0 22 10 A 17 17 0 1 1 8 -22 Z" fill={v('--cream-50')} />
          </svg>
        </span>
        <span className={css.stars}>
          {STARS.map(([x, y, s], i) => (
            <svg key={i} viewBox="-10 -10 20 20" focusable="false" style={px({ left: `${x}%`, top: `${y}%`, width: s, height: s })}>
              <path d={STAR} fill={v('--sun-100')} />
            </svg>
          ))}
        </span>
        <span className={css.clouds}>
          {/* (clear of the title column and of the header's controls: one high in the header's band, placed in
              SkyCap.module.css; one low on the right, which phones leave out) */}
          <Cloud className={`${css.cloud} ${css.cloudHigh}`} />
          <Cloud className={`${css.cloud} ${css.cloudLow}`} style={px({ left: '66%', top: '46%', width: 'clamp(64px, 8vw, 128px)' })} />
        </span>
        {hills ? (
          <>
            <svg className={css.hills} viewBox="0 0 1440 200" preserveAspectRatio="none" focusable="false">
              <path d={FAR} fill="var(--_far, var(--scene-hill-far))" />
              <path d={NEAR} fill="var(--_near, var(--scene-hill-near))" />
              <path d={NEAR_CREST} fill="none" stroke="var(--highlight)" strokeWidth="4" />
            </svg>
            {decor && <div className={css.decor}>{decor}</div>}
            <div className={css.hedge}>
              <svg className={css.bushes} viewBox="0 0 1440 120" preserveAspectRatio="none" focusable="false">
                {BUSHES.map(([d, c]) => <path key={c} d={d} fill={v(c)} opacity="0.95" />)}
                <path d={LIGHTS} fill={v('--grass-400')} />
              </svg>
              <svg viewBox="0 0 1440 120" preserveAspectRatio="none" focusable="false"><path d={GROUND} fill="currentColor" /></svg>
            </div>
          </>
        ) : (
          <>
            {decor && <div className={css.decor}>{decor}</div>}
            <svg className={css.lip} viewBox="0 0 1440 60" preserveAspectRatio="none" focusable="false"><path d={LIP} fill="currentColor" /></svg>
          </>
        )}
      </div>
      <div className={css.content}>{children}</div>
      <span ref={sentinel} className={css.sentinel} aria-hidden="true" />
    </div>
  );
}
