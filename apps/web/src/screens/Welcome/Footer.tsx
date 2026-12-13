import type { CSSProperties } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Icon, type IconName } from '@/ui/icons/Icon';
import { Carrot } from '@/ui/stickers/Carrot';
import { useInView } from './motion';
import { MascotSvg, StickerDisc } from './sceneParts';
import { Crack } from './Underground';
import css from './Footer.module.css';

/*
 * The landing's footer opens with its own stretch of the finale's tear (D-098), Țup's carrot patch growing in it, then
 * soil with pebbles and a cut through Țup's
 * home: the burrow at the end of the tunnel from the den, with his straw bed and leaf pillow, his first sticker framed on
 * the wall, a lantern hung from a root hook and his carrot stash. Lower down a mole digs its own tunnel, and at the very
 * bottom an underground stream runs, colder and deeper than the den. By day (light theme) Țup is not at home: he is out
 * on the turf watering his carrot patch, and the water's way down shows in the soil to the left (the carrot's long root,
 * a seed sprouting towards the light, two softer layers of earth). At night (dark theme) he sleeps in the burrow and
 * glow-worms light the soil. Painted colours are inline palette tokens; text is semantic (--scene-text on the dark soil; the
 * contrast theme drops the painting and the same tokens become black on white).
 * Motion: transform and opacity on HTML boxes only, on the den's 8 s period with no delays; none exists while the footer
 * is off screen (data-live).
 */
const v = (n: string) => `var(${n})`;
const LINKS = [['/jocuri/', 'nav.games', 'play'], ['/album/', 'nav.album', 'sticker'], ['/progres/', 'nav.progress', 'star']] as const satisfies ReadonlyArray<readonly [string, string, IconName]>;
/**
 * Pebbles keep clear of the words (bottom left) so the text never sits on a stone. Joined to the closing call, the words
 * start near the top, over the two stones in their column (`words`) and the sprout: those are left out then (CSS).
 */
const PEBBLES = [
  { x: 120, y: 170, rx: 22, ry: 13, words: true }, { x: 700, y: 160, rx: 20, ry: 12 },
  { x: 340, y: 150, rx: 14, ry: 9, words: true }, { x: 980, y: 470, rx: 18, ry: 11 }, { x: 1380, y: 430, rx: 14, ry: 9 }, { x: 1300, y: 190, rx: 24, ry: 14 },
  { x: 1420, y: 280, rx: 16, ry: 10 },
];
/** Layers of earth across the footer, darker as they go down. */
const LAYERS = [
  'M0 250 C 240 226 480 270 720 248 C 960 226 1200 262 1440 240',
  'M0 400 C 260 380 520 420 780 396 C 1020 374 1240 410 1440 392',
];

/** The stream's ripples across one copy (720 units): the same three strokes twice, so the strip repeats every 360. */
const RIPPLES = 'M20 14 h46 M150 26 h30 M260 12 h58 M380 14 h46 M510 26 h30 M620 12 h58';

/** Țup's home in the burrow's own units (340 × 300): the chamber is centred on (170, 190), 256 × 196 inside. */
function Burrow() {
  return (
    <svg viewBox="0 0 340 300" focusable="false" className={css.burrowArt}>
      <defs>
        <radialGradient id="footer-den" cx="0.45" cy="0.4" r="0.7"><stop offset="0" stopColor={v('--wood-600')} /><stop offset="1" stopColor={v('--wood-800')} /></radialGradient>
      </defs>
      {/* packed-earth rim first, then the hollow: the shaft from the den above narrows as it comes down, its walls
          uneven, and opens into the round chamber without a seam */}
      <path d="M118 -320 C 122 -230 114 -140 126 -60 C 132 0 130 60 133 112 H207 C 210 60 208 0 214 -60 C 226 -140 218 -230 222 -320 Z" fill={v('--earth-300')} opacity="0.45" />
      <ellipse cx="170" cy="190" rx="140" ry="108" fill={v('--earth-300')} opacity="0.55" />
      <path d="M127 -320 C 131 -230 123 -140 135 -60 C 141 0 139 60 142 112 H198 C 201 60 199 0 205 -60 C 217 -140 209 -230 213 -320 Z" fill={v('--wood-800')} />
      <path d="M127 -320 C 131 -230 123 -140 135 -60 C 141 0 139 60 142 112 H198 C 201 60 199 0 205 -60 C 217 -140 209 -230 213 -320 Z" fill={v('--ink-900')} opacity="0.4" />
      <path d="M160 -320 C 162 -200 156 -100 162 -20 C 164 30 162 70 163 104 H177 C 178 70 176 30 178 -20 C 184 -100 178 -200 180 -320 Z" fill={v('--ink-900')} opacity="0.22" />
      {/* a root and two pebbles in the shaft's walls */}
      <path d="M206 -10 C 196 -4 194 6 186 10" stroke={v('--wood-600')} strokeWidth="3" fill="none" strokeLinecap="round" />
      <ellipse cx="136" cy="40" rx="5" ry="3.5" fill={v('--stone-500')} /><ellipse cx="204" cy="76" rx="4" ry="3" fill={v('--stone-300')} />
      <ellipse cx="170" cy="190" rx="130" ry="98" fill="url(#footer-den)" />
      {/* a root comes through the ceiling and curls into the hook the lantern hangs from */}
      <path d="M62 132 C 70 112 64 104 74 96" stroke={v('--wood-800')} strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.8" />
      <path d="M108 92 C 100 102 96 108 92 114 C 89 118 88 119 88 121" stroke={v('--wood-600')} strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M88 119 V128 Q88 133 83.5 133 Q79 133 79 128.5" stroke={v('--stone-500')} strokeWidth="2.5" fill="none" strokeLinecap="round" />
      {/* his first sticker, framed on the wall */}
      <g transform="rotate(5 252 150)">
        <rect x="226" y="124" width="52" height="52" rx="6" fill={v('--wood-600')} />
        <rect x="231" y="129" width="42" height="42" rx="3" fill={v('--cream-100')} />
        <path d="M244 124 L252 112 L260 124" stroke={v('--wood-800')} strokeWidth="2" fill="none" strokeLinecap="round" />
        <circle cx="252" cy="112" r="2.5" fill={v('--stone-500')} />
      </g>
      <g transform="rotate(5 252 150)"><StickerDisc id="carrot/sun" cx={252} cy={150} r={16} /></g>
      {/* the carrot stash, right */}
      {[[288, 236, 150], [302, 248, 120], [274, 252, 170]].map(([x, y, r], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${r}) scale(0.5)`}><svg x="-50" y="-50" width="100" height="100" viewBox="0 0 100 100" overflow="visible"><Carrot /></svg></g>
      ))}
      {/* the straw bed and its leaf pillow */}
      <ellipse cx="160" cy="268" rx="92" ry="15" fill={v('--sun-600')} opacity="0.55" />
      <g stroke={v('--sun-600')} strokeWidth="3" strokeLinecap="round">
        <path d="M78 266 l26 -8 M96 272 l30 -4 M124 274 l28 -2 M154 275 l30 1 M184 274 l28 4 M208 270 l26 6 M92 260 l20 -10 M218 258 l22 -8 M140 262 l20 -6" />
      </g>
      <g stroke={v('--sun-400')} strokeWidth="2.5" strokeLinecap="round" opacity="0.9">
        <path d="M86 262 l22 -4 M118 266 l26 0 M170 268 l24 2 M200 264 l20 4" />
      </g>
      <path d="M72 254 C 74 238 100 232 116 244 C 104 256 84 260 72 254 Z" fill={v('--leaf-500')} />
      <path d="M74 252 C 88 248 100 246 114 244" stroke={v('--grass-700')} strokeWidth="2" fill="none" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Țup's watering can, in the gardener's own units (110 × 100, see .gardener), drawn upright: the body at his paws, the
 * handle at the back, a long spout with its rose up to the right. The CSS tips it forward about his paws (38, 79) to
 * pour, which puts the rose over the carrot's leaves; pouring is the still picture.
 */
function WateringCan() {
  return (
    <svg viewBox="0 0 110 100" focusable="false">
      <path d="M30 74 C 20 73 20 87 30 86" stroke={v('--water-600')} strokeWidth="3.2" fill="none" strokeLinecap="round" />
      <path d="M45 79 L 77 51 L 80 54 L 48 84 Z" fill={v('--water-600')} />
      <path d="M75 47 L 84 53 L 80 58 L 72 52 Z" fill={v('--stone-500')} />
      <path d="M76 48.5 L 83 53.5" stroke={v('--stone-300')} strokeWidth="1.4" strokeLinecap="round" />
      <path d="M28 71 Q 38 67 48 71 L 47 86 Q 46 89 43 89 H 33 Q 30 89 29 86 Z" fill={v('--water-400')} />
      <path d="M28.4 76 H 47.6" stroke={v('--water-600')} strokeWidth="2.4" />
      <path d="M32 79 V 86" stroke={v('--white')} strokeWidth="2.4" strokeLinecap="round" opacity="0.55" />
    </svg>
  );
}

/** The water from the rose (where the tipped can puts it): three drops in a short slanted line, onto the leaves. */
function Drops() {
  return (
    <svg viewBox="0 0 110 100" focusable="false">
      {([[90, 72.5, 2], [92.5, 77.5, 2.3], [95, 82.5, 2]] as const).map(([x, y, r]) => (
        <path key={y} d={`M${x} ${y - r * 1.8} Q ${x + r} ${y} ${x} ${y + r} Q ${x - r} ${y} ${x} ${y - r * 1.8} Z`} fill={v('--water-400')} />
      ))}
    </svg>
  );
}

/** The lantern on the hook: its light flickers (opacity on an HTML box), the lantern itself stays still. */
function Lantern() {
  return (
    <svg viewBox="0 0 30 46" focusable="false">
      <path d="M8 12 Q15 0 22 12" stroke={v('--stone-700')} strokeWidth="2" fill="none" />
      <rect x="5" y="10" width="20" height="6" rx="2" fill={v('--stone-500')} />
      <rect x="7" y="16" width="16" height="22" rx="5" fill={v('--sun-100')} />
      <circle cx="15" cy="27" r="5" fill={v('--sun-400')} />
      <rect x="5" y="37" width="20" height="5" rx="2" fill={v('--stone-500')} />
    </svg>
  );
}

/** The mole: a velvety body, a pink nose and two big pink digging hands, facing right (the way it digs). */
function Mole() {
  return (
    <svg viewBox="0 0 64 36" focusable="false">
      <path d="M5 20 c -4 0 -5 -2 -3 -3" stroke={v('--ear-pink')} strokeWidth="2" fill="none" strokeLinecap="round" />
      <ellipse cx="12" cy="31" rx="5" ry="2.6" fill={v('--ear-pink')} opacity="0.85" />
      <ellipse cx="27" cy="19" rx="23" ry="13" fill={v('--night-600')} />
      <ellipse cx="22" cy="13" rx="12" ry="4.5" fill={v('--night-500')} opacity="0.7" />
      <path d="M44 12 C 52 12 57 15 59 18 C 56 21 50 23 44 23 Z" fill={v('--night-600')} />
      <circle cx="59.5" cy="18" r="3.4" fill={v('--ear-pink')} />
      <circle cx="46" cy="15" r="1.5" fill={v('--ink-900')} />
      <g fill={v('--ear-pink')}>
        <ellipse cx="38" cy="31" rx="6" ry="3.4" transform="rotate(-20 38 31)" opacity="0.8" />
        <ellipse cx="50" cy="29" rx="6.5" ry="3.8" transform="rotate(-25 50 29)" />
      </g>
      <path d="M55 25.5 l3 -1.5 M56.5 28 l3.2 -0.6 M56 30.8 l3 0.6" stroke={v('--white')} strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

/**
 * The mole's tunnel (240 × 44): a gently winding burrow with a packed-earth rim and round ends, the left end a little
 * chamber where the mole starts, the right end the raw face it digs at.
 */
function MoleTunnel() {
  const d = 'M16 28 C 48 16 82 34 118 27 C 156 20 190 31 222 23';
  return (
    <svg className={css.moleTunnel} viewBox="0 0 240 44" focusable="false">
      <path d={d} stroke={v('--earth-300')} strokeOpacity="0.3" strokeWidth="33" fill="none" strokeLinecap="round" />
      <path d={d} stroke={v('--wood-800')} strokeWidth="28" fill="none" strokeLinecap="round" />
      <path d={d} stroke={v('--ink-900')} strokeOpacity="0.55" strokeWidth="28" fill="none" strokeLinecap="round" />
      <path d="M24 33 C 54 23 86 39 118 33 C 154 27 188 36 214 30" stroke={v('--ink-900')} strokeOpacity="0.3" strokeWidth="10" fill="none" strokeLinecap="round" />
      <path d="M228 12 l4 4 M232 24 l5 1 M228 35 l4 -3" stroke={v('--earth-300')} strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />
    </svg>
  );
}

/**
 * `joined`: the closing call („Gata de joacă?”, Underground) sits right above in the same earth. The footer then does
 * not tear the page open again, and leaves out its burrow and the gardener on the rim: the den above is the page's one
 * burrow, and the soil's colours carry on from the band's foot without a seam.
 */
export function Footer({ onNavigate, joined = false }: { onNavigate(): void; joined?: boolean }) {
  const { t } = useTranslation('shell');
  const [live, inView] = useInView<HTMLSpanElement>({ live: true, margin: '0px' });
  return (
    <footer className={css.footer} data-live={inView || undefined} data-joined={joined || undefined}>
      <div className={css.soil} style={{ '--_soil-a': v(joined ? '--wood-800' : '--earth-700'), '--_soil-b': v('--wood-800'), '--_soil-c': v('--ink-900'),
        '--_night-a': v(joined ? '--night-900' : '--wood-800'), '--_night-b': v('--night-900') } as CSSProperties}>
        <span ref={live} className={css.sentinel} aria-hidden="true" />
        {/* the page tears open again (another stretch of the same edge), with Țup's carrot patch in the turf; the burrow's
            shaft starts under it */}
        {!joined && <Crack variant="footer" />}
        <svg className={css.strata} viewBox="0 0 1440 660" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false">
          {LAYERS.map((d, i) => <path key={i} d={`${d} V660 H0 Z`} fill={v('--ink-900')} opacity={0.06 + i * 0.03} />)}
          <g className={css.seams} stroke={v('--earth-300')} strokeWidth="2" strokeDasharray="2 14" strokeLinecap="round" opacity="0.22" fill="none">
            <path d="M760 248 C 960 226 1200 262 1440 240" /><path d="M800 396 C 1020 374 1240 410 1440 392" />
          </g>
          {/* roots hanging under the tear */}
          <g stroke={v('--wood-800')} strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.6">
            <path d="M260 90 C 270 130 250 160 268 200" /><path d="M262 140 C 280 150 286 166 302 170" /><path d="M640 96 C 630 130 650 160 640 196" />
            <path d="M1220 84 C 1232 120 1214 150 1228 186" />
          </g>
          {/* by day's story: two softer layers of earth under the carrot patch, and a seed sprouting towards the light,
              its first root going down (wide screens; the left soil is otherwise bare) */}
          <g className={css.sprout}>
            <path d="M0 132 C 160 116 340 150 560 132 C 650 125 720 132 760 140 C 600 156 420 168 220 160 C 120 156 50 164 0 172 Z" fill={v('--earth-500')} opacity="0.25" />
            <path d="M0 214 C 180 198 380 228 600 210 C 680 204 730 210 770 218 C 620 236 440 244 240 238 C 130 235 60 242 0 250 Z" fill={v('--earth-700')} opacity="0.25" />
            <g transform="translate(410 196)">
              <path d="M2 6 C 4 22 -4 34 2 50 M2 22 C 10 28 14 36 22 38 M0 32 C -8 36 -12 44 -20 46" stroke={v('--earth-300')} strokeWidth="2.5" fill="none" strokeLinecap="round" opacity="0.8" />
              <path d="M2 -4 C 0 -22 8 -34 4 -52" stroke={v('--leaf-500')} strokeWidth="4" fill="none" strokeLinecap="round" />
              <path d="M4 -50 C -6 -62 -20 -60 -22 -52 C -12 -46 -2 -46 4 -50 Z M4 -50 C 12 -64 26 -64 28 -56 C 20 -48 10 -46 4 -50 Z" fill={v('--leaf-500')} />
              <ellipse cx="0" cy="0" rx="11" ry="8" transform="rotate(-20)" fill={v('--wood-600')} />
              <path d="M-6 -2 C -2 -6 4 -6 8 -3" stroke={v('--earth-300')} strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.7" />
            </g>
          </g>
          {/* a fossil snail shell deep down */}
          <g transform="translate(1090 330) rotate(-14)" fill="none" stroke={v('--earth-300')} strokeWidth="3" strokeLinecap="round" opacity="0.5">
            <path d="M0 0 m-16 0 a16 16 0 1 1 32 0 a11 11 0 1 1 -22 0 a6 6 0 1 1 12 0 a2.5 2.5 0 1 1 -5 0" />
          </g>
          {PEBBLES.map((p, i) => (
            <g key={i} className={css.pebble} data-words={p.words || undefined}>
              <ellipse cx={p.x} cy={p.y} rx={p.rx} ry={p.ry} fill={v(i % 2 ? '--stone-500' : '--stone-300')} opacity="0.85" />
              <ellipse cx={p.x - p.rx * 0.3} cy={p.y - p.ry * 0.35} rx={p.rx * 0.35} ry={p.ry * 0.25} fill={v('--white')} opacity="0.35" />
            </g>
          ))}
        </svg>
        <span className={css.worm} aria-hidden="true">
          <svg viewBox="0 0 84 24" focusable="false"><path d="M6 14 c 12 -14 24 14 36 0 c 12 -14 24 14 36 0" stroke={v('--ear-pink')} strokeWidth="9" fill="none" strokeLinecap="round" /></svg>
        </span>

        {/* Țup's burrow, in the same column as the finale's den: the tunnel from the den comes straight down into it */}
        {!joined && <div className={css.burrowRow} aria-hidden="true">
          <span />
          <div className={css.burrow}>
            <Burrow />
            <span className={css.lampGlow} />
            <span className={css.lantern}><Lantern /></span>
            {/* at night only (CSS): by day he is out watering his carrots (.gardener) */}
            <span className={css.tup}>
              <span className={css.breathe}><MascotSvg who="tup" /></span>
              <span className={css.zzz}><span>z</span><span>z</span><span>Z</span></span>
            </span>
            {[[6, 40], [90, 26], [94, 70], [22, 18]].map(([x, y], i) => (
              <span key={i} className={`${css.worm2} ${i % 2 ? css.glowB : css.glowA}`} style={{ left: `${x}%`, top: `${y}%` }} />
            ))}
            <span className={css.sign}>{t('welcome.footerBurrow')}</span>
          </div>
        </div>}

        <div className={css.content}>
          <p className={css.brand}>
            <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true" focusable="false">
              <path d="M6 26 C 6 12 14 5 27 5 C 27 18 20 26 6 26 Z" fill={v('--grass-400')} />
              <path d="M6 26 C 12 20 17 15 22 10" stroke={v('--grass-700')} strokeWidth="2.5" fill="none" strokeLinecap="round" />
            </svg>
            Poiana
          </p>
          <p className={css.made}>{t('welcome.footerMade')}</p>
          <nav aria-label={t('welcome.footerNav')}>
            <ul className={css.links}>
              {LINKS.map(([to, key, icon]) => <li key={to}><Link to={to} onClick={onNavigate}><Icon name={icon} size={18} />{t(key)}</Link></li>)}
            </ul>
          </nav>
          <p className={css.small}>{t('welcome.benefit2')}</p>
          <p className={css.small}>© 2026 Poiana</p>
        </div>

        {/* deep down: a mole digging its tunnel, then the underground stream */}
        <div className={css.deep} aria-hidden="true">
          <span className={css.moleLane}>
            <MoleTunnel />
            <span className={css.mole}><span className={css.moleBob}><Mole /></span></span>
            <span className={css.dig}>
              <svg viewBox="0 0 24 24" focusable="false"><circle cx="5" cy="14" r="3" fill={v('--earth-300')} /><circle cx="14" cy="7" r="2.4" fill={v('--wood-600')} /><circle cx="19" cy="16" r="2" fill={v('--earth-300')} /></svg>
            </span>
          </span>
          <svg className={css.stream} viewBox="0 0 1440 60" preserveAspectRatio="none" focusable="false">
            <path d="M0 18 C 180 8 360 26 540 16 C 720 6 900 24 1080 14 C 1260 6 1360 18 1440 14 V60 H0 Z" fill={v('--water-600')} opacity="0.4" />
            <path d="M0 22 C 180 12 360 30 540 20 C 720 10 900 28 1080 18 C 1260 10 1360 22 1440 18" stroke={v('--water-400')} strokeWidth="2.5" fill="none" opacity="0.55" />
          </svg>
          <span className={css.ripples}>
            <svg viewBox="0 0 720 40" preserveAspectRatio="none" focusable="false">
              <path d={RIPPLES} stroke={v('--water-400')} strokeWidth="3" strokeLinecap="round" opacity="0.6" />
            </svg>
            <svg viewBox="0 0 720 40" preserveAspectRatio="none" focusable="false">
              <path d={RIPPLES} stroke={v('--water-400')} strokeWidth="3" strokeLinecap="round" opacity="0.6" />
            </svg>
          </span>
        </div>
      </div>
      {/* by day: Țup on the turf beside his carrot patch (the Crack's carrot), watering it; outside the soil's clip */}
      {!joined && <div className={css.gardener} aria-hidden="true">
        <span className={css.gTup}><span className={css.breathe}><MascotSvg who="tup" /></span></span>
        <span className={css.can}><WateringCan /></span>
        <span className={css.drops}><Drops /></span>
      </div>}
    </footer>
  );
}
