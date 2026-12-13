import { useId, useLayoutEffect, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Button } from '@/ui/Button';
import type { IconName } from '@/ui/icons/Icon';
import { LanguageSwitch } from '@/ui/LanguageSwitch';
import { MotionSwitch } from '@/ui/MotionSwitch';
import { playPauseCorner } from '@/ui/PlayPause';
import { MOTIFS } from '@/ui/stickers';
import { ThemeSwitch } from '@/ui/ThemeSwitch';
import { useQuietNotices } from '@/ui/Toast';
import { PillGroup, PillLink } from '@/ui/Pill';
import { Overline } from '@/ui/page/Section';
import { HeroScene } from './HeroScene';
import { useInView, useSceneMotion } from '@/ui/scenery/motion';
import { Cast } from './Cast';
import { MeadowTex } from './MeadowDecor';
import { HOME_STATE } from '@/app/home';
import css from './Hero.module.css';

/*
 * The landing hero (D-098): a painted glade that follows the colour theme (day sun or night moon), the headline
 * straight on the sky's dark side, a sun-yellow „Intră în poiană”, and Țup and Martinel standing on the meadow.
 * The top bar holds the logo, glass tabs to the games, album and progress, and the theme and language pills; the motion
 * switch, which stops (and restarts) every animation on the page (WCAG 2.2.2, R4), sits at the hero's bottom right. Painted colours are inline palette tokens; text is semantic.
 * `data-og-hide` marks the controls that the sharing card leaves out (scripts/prerender-hero.mjs photographs the hero):
 * `keep` keeps their place, `drop` lets the copy close up.
 */
// Soap bubbles drift over the meadow, each carrying one of the stickers' toys (R4 art: round sticker badges floating in
// the sky read as unexplained UI badges). The number block floats left of Țup, clear of both speech bubbles. Wider
// screens only: a phone's crop has no free sky for them (Hero.module.css).
const FLOATERS = [
  { id: 'apple', x: 0, y: 62, s: 4, d: 0 }, { id: 'number-block', x: -6, y: 14, s: 3.75, d: -1.6 }, { id: 'carrot', x: 92, y: 46, s: 3.5, d: -2.4 },
];
// Trailing slashes: the static host serves each route as a folder, so the slash-less address costs a redirect.
const NAV = [['/jocuri/', 'nav.games', 'play'], ['/album/', 'nav.album', 'sticker'], ['/progres/', 'nav.progress', 'star']] as const satisfies ReadonlyArray<readonly [string, string, IconName]>;
const HEDGE_LIGHTS = [[34, 77, 6], [437, 62, 6], [962, 68, 11], [813, 69, 6], [1159, 76, 7], [1382, 64, 8], [178, 65, 8], [31, 69, 12], [241, 60, 7], [206, 56, 6], [952, 71, 7], [1396, 73, 7], [916, 72, 7], [268, 69, 11], [785, 59, 9], [861, 62, 6], [552, 74, 8], [40, 62, 7], [807, 75, 11], [1181, 59, 6], [299, 62, 9], [528, 56, 12], [1249, 66, 12], [606, 68, 6], [152, 58, 7], [1193, 76, 7], [31, 75, 8], [761, 75, 9], [260, 74, 9], [1176, 60, 12], [790, 61, 11], [315, 65, 7], [1250, 63, 11], [388, 61, 11], [1288, 73, 7], [1406, 68, 9], [1236, 58, 9], [97, 59, 6], [79, 72, 8], [488, 78, 9], [526, 69, 12], [1221, 71, 8], [1065, 61, 11], [140, 60, 7], [981, 73, 11], [1261, 75, 6]] as const;
const px = (o: Record<string, string | number>) => o as CSSProperties;
/** The sparkles that burst from „Intră în poiană” when it is pointed at or pressed: where each one flies (px) and its colour. */
const BURST = [[-150, -30, '--sun-100'], [-96, -54, '--white'], [-20, -64, '--sun-400'], [70, -58, '--white'], [146, -34, '--sun-100'], [160, 26, '--sun-400'], [-166, 22, '--white']] as const;
const STAR4 = 'M0 -9 L2.2 -2.2 L9 0 L2.2 2.2 L0 9 L-2.2 2.2 L-9 0 L-2.2 -2.2 Z';

/** A soap bubble with a sticker's toy inside: a clear film tinted at its rim, a bright edge and the window's highlight. */
function Bubble({ motif }: { motif: string }) {
  const g = `bb${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const Motif = MOTIFS[motif];
  return (
    <span className={css.bubble}>
      <svg viewBox="0 0 100 100" focusable="false">
        <defs>
          <radialGradient id={g} cx="0.42" cy="0.4" r="0.6">
            <stop offset="0.55" stopColor="var(--white)" stopOpacity="0.06" /><stop offset="0.82" stopColor="var(--sky-200)" stopOpacity="0.3" />
            <stop offset="0.93" stopColor="var(--violet-300)" stopOpacity="0.5" /><stop offset="1" stopColor="var(--white)" stopOpacity="0.85" />
          </radialGradient>
        </defs>
        {Motif && <g transform="translate(21 23) scale(0.58)"><Motif /></g>}
        <circle cx="50" cy="50" r="48" fill={`url(#${g})`} stroke="var(--white)" strokeOpacity="0.8" strokeWidth="1.5" />
        <path d="M19 40 A33 33 0 0 1 38 18" stroke="var(--white)" strokeWidth="5" strokeLinecap="round" fill="none" opacity="0.85" />
        <circle cx="18" cy="50" r="2.6" fill="var(--white)" opacity="0.8" /><path d="M70 84 A38 38 0 0 0 84 70" stroke="var(--white)" strokeWidth="2.5" strokeLinecap="round" fill="none" opacity="0.5" />
      </svg>
    </span>
  );
}
const LIGHTS = HEDGE_LIGHTS.map(([x, y, r]) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`).join('');
const BUSHES = [
  ['M0 120 V70 Q48 22 97 70 Q144 22 191 70 Q240 20 289 70 Q331 30 374 70 Q421 20 469 70 Q518 16 568 70 Q609 31 651 70 Q695 22 740 70 Q781 32 822 70 Q873 19 924 70 Q964 16 1005 70 Q1051 17 1097 70 Q1147 22 1197 70 Q1247 17 1297 70 Q1346 31 1396 70 Q1418 36 1440 70 V120 Z', '--grass-700'],
  ['M0 120 V84 Q30 60 61 84 Q94 61 127 84 Q166 55 206 84 Q248 62 290 84 Q325 48 360 84 Q399 48 438 84 Q476 56 514 84 Q554 55 594 84 Q631 53 669 84 Q709 62 750 84 Q787 60 824 84 Q860 54 897 84 Q928 45 959 84 Q994 54 1029 84 Q1067 55 1105 84 Q1135 53 1165 84 Q1204 60 1243 84 Q1279 59 1315 84 Q1349 59 1384 84 Q1412 50 1440 84 V120 Z', '--grass-500'],
] as const;

/**
 * One row of the hedge: its own <svg> in an HTML box, so growing it with the scroll (`data-m`, on the outer box) is a
 * compositor move; the row's arrival runs on the inner box.
 */
function HedgeRow({ m, className, children }: { m?: string; className?: string; children: ReactNode }) {
  const art = <div className={className}><svg viewBox="0 0 1440 120" preserveAspectRatio="none" focusable="false">{children}</svg></div>;
  return m ? <div data-m={m} className={css.row}>{art}</div> : art;
}

/** The meadow's wavy edge under the hedge, in units of the hedge's box (0–1; it was M0 120 V100 C 240 86 … of 1440 × 120). */
const GROUND = 'M0 1V0.8333C0.1667 0.7167 0.3333 0.7 0.5 0.8C0.6667 0.9 0.8333 0.8833 1 0.7667V1Z';

/**
 * The strip of meadow at the hero's foot, under the hedge: the games band's colour and its texture (MeadowTex), whose
 * rows start at the strip's foot, so the pattern runs on into the band below with no plain band between (product
 * owner). The wave is a clip in the box's own units, so the texture keeps its size at any width (no stretching).
 */
function MeadowStrip() {
  const id = `ms${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <div className={css.ground}>
      <svg focusable="false">
        <defs>
          <clipPath id={`${id}c`} clipPathUnits="objectBoundingBox"><path d={GROUND} /></clipPath>
          <MeadowTex id={`${id}t`} y="100%" />
        </defs>
        <g clipPath={`url(#${id}c)`}>
          <rect width="100%" height="100%" fill="currentColor" />
          <rect className={css.groundTex} width="100%" height="100%" fill={`url(#${id}t)`} />
        </g>
      </svg>
    </div>
  );
}

// The eyebrow is the h1's first line: the search phrase („Jocuri educative pentru copii de 3–10 ani”) belongs to the
// page's main heading; it still looks like the frosted chip above the greeting (D-101: the library's glass Overline). A visually hidden „. ” ends it,
// so the heading's text (what search engines and copy-paste read) is two sentences, not „…3–10 ani Bun venit…”.
function Title() {
  const { t } = useTranslation('shell');
  const full = t('welcome.title');
  const kicker = t('welcome.eyebrow');
  const m = /^(.*?)(Poiana\W*)$/u.exec(full);
  const lead = m ? m[1]! : '';
  const name = m ? m[2]! : full;
  return (
    <h1 id="welcome-title" className={css.title} aria-label={`${kicker}. ${full}`}>
      <Overline as="span" tone="glass" icon="star" className={css.eyebrow}>{kicker}</Overline><span className="visually-hidden">.</span>{' '}
      {lead && <span className={css.titleLead}>{lead}</span>}
      <span className={css.brand} style={px({ '--_c': 'var(--sun-400)', '--_e': 'var(--carrot-700)' })}>
        {[...name].map((ch, i) => <span key={i} className={css.letter} style={px({ '--_i': i })}><span className={css.ripple}>{ch}</span></span>)}
      </span>
    </h1>
  );
}

export function Hero({ onEnter, onNavigate }: { onEnter(): void; onNavigate(): void }) {
  const { t } = useTranslation('shell');
  const stageRef = useSceneMotion<HTMLElement>();
  // Every loop in the hero (scene, floaters, button light) stops once less than a third of it is on screen (R2, R3
  // perf: a strip of hedge at the top of the screen kept all of them running), and the friends rest once less than half
  // of it is: their moves are the hero's dearest.
  const [liveRef, live] = useInView<HTMLElement>({ live: true, margin: '0px', initial: true, share: 0.3 });
  const [castRef, castLive] = useInView<HTMLElement>({ live: true, margin: '0px', initial: true, share: 0.5 });
  // While the friends fill the screen, background notices wait (the first „merge și fără internet” toast; R3 mobile).
  useQuietNotices(castLive);
  // Pointing at „Intră în poiană” (or pressing it on a touch screen) makes the friends cheer (R5): a counter they watch.
  const [cheer, setCheer] = useState(0);
  const eager = (e: PointerEvent<HTMLButtonElement>) => { if ((e.type === 'pointerdown') === (e.pointerType === 'touch')) setCheer((c) => c + 1); };
  // On GitHub Pages the first paint is a pre-rendered copy of this hero (scripts/prerender-hero.mjs, D-101), whose
  // entrance has been playing since `__poianaPrerender`. This hero replaces it before the next paint; its animations
  // jump to the same moment, so the entrance carries on instead of starting again.
  useLayoutEffect(() => {
    const t0 = (window as { __poianaPrerender?: number }).__poianaPrerender;
    const el = stageRef.current;
    if (t0 === undefined || !el?.getAnimations) return;
    const dt = performance.now() - t0;
    // (only the clock-driven ones: the scroll-driven depth follows the scroll and takes no time)
    for (const a of el.getAnimations({ subtree: true })) if (a.timeline === document.timeline) a.currentTime = dt;
  }, [stageRef]);

  const toTop = () => window.scrollTo({ top: 0, behavior: document.documentElement.dataset.reducedMotion === 'true' ? 'auto' : 'smooth' });

  return (
    <section ref={(el) => { stageRef.current = el; liveRef(el); castRef(el); }} className={css.hero} data-off={live ? undefined : ''} aria-labelledby="welcome-title">
      <HeroScene />

      <div className={css.bar}>
        <div className={css.start}>
          {/* the logo links home, like the header's (here it only brings the page back to its top) */}
          <Link to="/" state={HOME_STATE} className={css.logo} aria-label={t('nav.home')} onClick={toTop}>
            <svg viewBox="0 0 32 32" width="34" height="34" aria-hidden="true" focusable="false">
              <path d="M6 26 C 6 12 14 5 27 5 C 27 18 20 26 6 26 Z" fill="var(--grass-400)" />
              <path d="M6 26 C 12 20 17 15 22 10" stroke="var(--grass-700)" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            </svg>
            Poiana
          </Link>
          <PillGroup as="nav" label={t('nav.label')} className={css.nav} data-og-hide="keep">
            {NAV.map(([to, key, icon]) => <PillLink key={to} to={to} icon={icon} onClick={onNavigate}>{t(key)}</PillLink>)}
          </PillGroup>
        </div>
        <div className={css.pickers} data-og-hide="keep">
          <ThemeSwitch variant="pill" />
          <LanguageSwitch variant="pill" />
        </div>
      </div>

      <div className={css.content}>
        <div className={css.copy} data-m="copy">
          <Title />
          <p className={css.lead}>{t('welcome.lead')}</p>
          <div className={css.actions} data-og-hide="drop">
            <Button size="lg" variant="secondary" icon="play" className={css.enter} onClick={onEnter} onPointerEnter={eager} onPointerDown={eager}>{t('welcome.enter')}</Button>
            {/* a burst of sparkles when the button is pointed at or pressed (CSS, R5) */}
            <span className={css.burst} aria-hidden="true">
              {BURST.map(([x, y, c], i) => (
                <svg key={i} viewBox="-10 -10 20 20" focusable="false" style={px({ '--_x': `${x}px`, '--_y': `${y}px`, '--_d': `${i * 30}ms` })}><path d={STAR4} fill={`var(${c})`} /></svg>
              ))}
            </span>
          </div>
        </div>

        <div className={css.cast} data-m="cast" aria-hidden="true">
          <div className={css.floaters}>
            {FLOATERS.map((f) => (
              <span key={f.id} className={css.floater} style={px({ left: `${f.x}%`, top: `${f.y}%`, width: `${f.s}rem`, '--_d': `${f.d}s` })}>
                <Bubble motif={f.id} />
              </span>
            ))}
          </div>
          <Cast live={castLive} cheer={cheer} />
        </div>
      </div>

      {/* the glade ends in a hedge of round bushes that the games' meadow grows out of; it grows taller as the page scrolls */}
      <div className={css.wave} aria-hidden="true">
        {BUSHES.map(([d, c]) => <HedgeRow key={c} m="bush" className={css.bush}><path d={d} fill={`var(${c})`} /></HedgeRow>)}
        <HedgeRow m="lights" className={css.bushLights}><path d={LIGHTS} fill="var(--grass-400)" /></HedgeRow>
        <MeadowStrip />
      </div>
      {/* the hero's play/pause: it stops every animation on the page (WCAG 2.2.2) and starts them again; at the
           section's bottom right, inset from the window's edge, the same disc and place as the sticker band's (product owner) */}
      <div className={`${playPauseCorner} ${css.motion}`} data-og-hide="drop"><MotionSwitch /></div>
    </section>
  );
}
