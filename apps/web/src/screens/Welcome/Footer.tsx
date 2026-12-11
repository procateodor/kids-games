import type { CSSProperties } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { CharacterRenderer } from '@/engine-kit/characters/CharacterRenderer';
import { Icon, type IconName } from '@/ui/icons/Icon';
import { Carrot } from '@/ui/stickers/Carrot';
import { Crack } from './Underground';
import css from './Footer.module.css';

/*
 * The landing's footer opens with the same tear as the finale (D-098), then soil with pebbles and a cut through Țup's burrow where he sits by his carrots; at night (dark theme) he sleeps and glow-worms light the soil. Painted colours are inline palette tokens; text is semantic
 * (--scene-text on the dark soil; the contrast theme drops the soil and the same tokens become black on white).
 */
const v = (n: string) => `var(${n})`;
const LINKS = [['/jocuri', 'nav.games', 'play'], ['/album', 'nav.album', 'sticker'], ['/progres', 'nav.progress', 'star']] as const satisfies ReadonlyArray<readonly [string, string, IconName]>;
/** Pebbles keep clear of the words (bottom left) so the text never sits on a stone. */
const PEBBLES = [
  { x: 120, y: 170, rx: 22, ry: 13 }, { x: 560, y: 210, rx: 26, ry: 15 }, { x: 760, y: 430, rx: 16, ry: 10 }, { x: 700, y: 160, rx: 20, ry: 12 },
  { x: 340, y: 150, rx: 14, ry: 9 }, { x: 980, y: 520, rx: 18, ry: 11 }, { x: 1380, y: 470, rx: 14, ry: 9 }, { x: 1300, y: 190, rx: 24, ry: 14 },
  { x: 1180, y: 600, rx: 12, ry: 8 }, { x: 820, y: 590, rx: 22, ry: 13 }, { x: 1420, y: 280, rx: 16, ry: 10 },
];
/** Layers of earth across the taller footer, darker as they go down. */
const LAYERS = [
  'M0 250 C 240 226 480 270 720 248 C 960 226 1200 262 1440 240',
  'M0 400 C 260 380 520 420 780 396 C 1020 374 1240 410 1440 392',
  'M0 540 C 300 520 560 556 840 534 C 1080 516 1280 546 1440 530',
];

export function Footer({ onNavigate }: { onNavigate(): void }) {
  const { t } = useTranslation('shell');
  const privacy = import.meta.env.VITE_PLATFORM === 'on' ? 'welcome.benefit2Platform' : 'welcome.benefit2';
  return (
    <footer className={css.footer}>
      <div className={css.soil} style={{ '--_soil-a': v('--earth-700'), '--_soil-b': v('--wood-800'), '--_soil-c': v('--ink-900'),
        '--_night-a': v('--wood-800'), '--_night-b': v('--night-900') } as CSSProperties}>
        {/* the page tears open again, the same edge as under „Gata de joacă?”; the burrow's shaft starts under it */}
        <Crack />
        <svg className={css.strata} viewBox="0 0 1440 660" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false">
          {LAYERS.map((d, i) => <path key={i} d={`${d} V660 H0 Z`} fill={v('--ink-900')} opacity={0.06 + i * 0.03} />)}
          <g stroke={v('--earth-300')} strokeWidth="2" strokeDasharray="2 14" strokeLinecap="round" opacity="0.22" fill="none">
            {LAYERS.map((d, i) => <path key={i} d={d} />)}
          </g>
          {/* roots hanging under the tear */}
          <g stroke={v('--wood-800')} strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.6">
            <path d="M260 90 C 270 130 250 160 268 200" /><path d="M262 140 C 280 150 286 166 302 170" /><path d="M640 96 C 630 130 650 160 640 196" />
            <path d="M1220 84 C 1232 120 1214 150 1228 186" />
          </g>
          {/* a fossil snail shell deep down */}
          <g transform="translate(1090 330) rotate(-14)" fill="none" stroke={v('--earth-300')} strokeWidth="3" strokeLinecap="round" opacity="0.5">
            <path d="M0 0 m-16 0 a16 16 0 1 1 32 0 a11 11 0 1 1 -22 0 a6 6 0 1 1 12 0 a2.5 2.5 0 1 1 -5 0" />
          </g>
          {PEBBLES.map((p, i) => (
            <g key={i} className={css.pebble}>
              <ellipse cx={p.x} cy={p.y} rx={p.rx} ry={p.ry} fill={v(i % 2 ? '--stone-500' : '--stone-300')} opacity="0.85" />
              <ellipse cx={p.x - p.rx * 0.3} cy={p.y - p.ry * 0.35} rx={p.rx * 0.35} ry={p.ry * 0.25} fill={v('--white')} opacity="0.35" />
            </g>
          ))}
          {/* a buried carrot and a worm */}
          <g transform="translate(430 160) rotate(150) scale(0.9)"><svg x="-50" y="-50" width="100" height="100" viewBox="0 0 100 100" overflow="visible"><Carrot /></svg></g>
          <path className={css.worm} d="M780 300 c 12 -14 24 14 36 0 c 12 -14 24 14 36 0" stroke={v('--ear-pink')} strokeWidth="9" fill="none" strokeLinecap="round" />
        </svg>

        {/* Țup's burrow, in the same column as the finale's den: the tunnel from the den comes straight down into it */}
        <div className={css.burrowRow} aria-hidden="true">
        <span />
        <div className={css.burrow}>
          <svg viewBox="0 0 340 300" focusable="false">
            <defs>
              <radialGradient id="footer-den" cx="0.5" cy="0.4" r="0.65"><stop offset="0" stopColor={v('--wood-600')} /><stop offset="1" stopColor={v('--wood-800')} /></radialGradient>
              <radialGradient id="footer-lamp"><stop offset="0" stopColor={v('--sun-400')} stopOpacity="0.55" /><stop offset="1" stopColor={v('--sun-400')} stopOpacity="0" /></radialGradient>
            </defs>
            {/* packed-earth rim first, then the hollow: the shaft from the den above and the round chamber join without a seam */}
            <path d="M170 -320 V110" stroke={v('--earth-300')} strokeOpacity="0.45" strokeWidth="76" fill="none" />
            <g transform="translate(-30 0)">
            <ellipse cx="200" cy="186" rx="138" ry="102" fill={v('--earth-300')} opacity="0.55" />
            </g>
            <path d="M170 -320 V110" stroke={v('--wood-800')} strokeWidth="62" fill="none" />
            <path d="M170 -320 V110" stroke={v('--ink-900')} strokeOpacity="0.4" strokeWidth="62" fill="none" />
            <path d="M170 -320 V100" stroke={v('--ink-900')} strokeOpacity="0.25" strokeWidth="26" fill="none" />
            <g transform="translate(-30 0)">
            <ellipse cx="200" cy="186" rx="128" ry="92" fill="url(#footer-den)" />
            <ellipse cx="200" cy="150" rx="110" ry="80" fill="url(#footer-lamp)" className={css.glow} />
            {/* a straw bed and the carrot stash */}
            <g stroke={v('--sun-600')} strokeWidth="3" strokeLinecap="round" opacity="0.9">
              <path d="M112 262 l26 -8 M130 266 l30 -4 M156 268 l28 -2 M186 268 l30 2 M214 266 l26 6 M236 262 l22 6 M124 256 l20 -10 M226 254 l22 -8" />
            </g>
            <ellipse cx="190" cy="264" rx="86" ry="10" fill={v('--sun-600')} opacity="0.35" />
            {[[290, 232, 150], [304, 244, 120], [276, 248, 170]].map(([x, y, r], i) => (
              <g key={i} transform={`translate(${x} ${y}) rotate(${r}) scale(0.5)`}><svg x="-50" y="-50" width="100" height="100" viewBox="0 0 100 100" overflow="visible"><Carrot /></svg></g>
            ))}
            {/* a little round window of light: the lantern on a root hook */}
            <path d="M118 120 q-2 14 0 20" stroke={v('--wood-800')} strokeWidth="2.5" fill="none" />
            <rect x="110" y="140" width="16" height="22" rx="5" fill={v('--sun-100')} /><circle cx="118" cy="151" r="4.5" fill={v('--sun-400')} className={css.glow} />
            </g>
          </svg>
          <span className={css.den}>
            <CharacterRenderer character="tup" size={150} idle />
            <span className={css.zzz}><span>z</span><span>z</span><span>Z</span></span>
          </span>
          {[[6, 40], [90, 26], [94, 70], [22, 18]].map(([x, y], i) => (
            <span key={i} className={css.worm2} style={{ left: `${x}%`, top: `${y}%`, '--_i': i } as CSSProperties} />
          ))}
          <span className={css.sign}>{t('welcome.footerBurrow')}</span>
        </div>
        </div>

        <div className={css.content}>
          <p className={css.brand}>
            <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true" focusable="false">
              <path d="M6 26 C 6 12 14 5 27 5 C 27 18 20 26 6 26 Z" fill={v('--grass-400')} />
              <path d="M6 26 C 12 20 17 15 22 10" stroke={v('--grass-700')} strokeWidth="2.5" fill="none" strokeLinecap="round" />
            </svg>
            Poiana
          </p>
          <p className={css.made}>{t('welcome.footerMade')}</p>
          <nav aria-label={t('nav.label')}>
            <ul className={css.links}>
              {LINKS.map(([to, key, icon]) => <li key={to}><Link to={to} onClick={onNavigate}><Icon name={icon} size={18} />{t(key)}</Link></li>)}
            </ul>
          </nav>
          <p className={css.small}>{t(privacy)}</p>
          <p className={css.small}>© 2026 Poiana</p>
        </div>
      </div>
    </footer>
  );
}
