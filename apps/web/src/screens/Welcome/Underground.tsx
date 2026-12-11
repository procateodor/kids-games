import type { CSSProperties, Ref } from 'react';
import { useTranslation } from 'react-i18next';
import { CharacterRenderer } from '@/engine-kit/characters/CharacterRenderer';
import { Button } from '@/ui/Button';
import { StickerCut } from '@/ui/Sticker';
import css from './Underground.module.css';

/*
 * „Gata de joacă?” as a peek under the glade (D-098): a full-width band where the page tears open (an earthen lip, crumbs
 * and roots), showing layered soil with glow-worms, crystals and stickers buried like treasure, and a lantern-lit den
 * where Țup and Martinel wait; a tunnel comes down from the tear into the den and another leaves it downwards; the tear closes again below, and the footer opens with the same tear, its burrow's shaft carrying the tunnel on. Painted colours are inline palette tokens; text is semantic.
 */
const v = (n: string) => `var(${n})`;
const px = (o: Record<string, string | number>) => o as CSSProperties;
const GLOWWORMS = [[6, 34], [14, 78], [27, 58], [44, 86], [58, 26], [69, 80], [86, 30], [95, 64]] as const;
const CRYSTALS = [{ x: 3, y: 58, c: '--violet-300', r: -14, s: 1 }, { x: 52, y: 84, c: '--water-400', r: 10, s: 0.8 }, { x: 96, y: 40, c: '--violet-300', r: 8, s: 1.1 }] as const;
const BURIED = [{ id: 'apple/sun', x: 44, y: 70, r: -24 }, { id: 'bear-paw/mint', x: 37, y: 80, r: 18 }, { id: 'carrot/mint', x: 61, y: 66, r: -30 }, { id: 'butterfly/sun', x: 90, y: 82, r: 14 }] as const;
const PEBBLES = [[120, 260, 16, 10], [380, 330, 22, 13], [700, 300, 14, 9], [930, 350, 20, 12], [1220, 280, 18, 11], [1360, 360, 12, 8], [560, 370, 10, 7]] as const;

/** The torn rim: the page surface breaks off along an irregular lip of lighter earth, loose crumbs and roots showing. */
const RIM = 'M0 0 H1440 V44 L1440 44 L1434 53 L1378 29 L1347 66 L1322 32 L1300 48 L1272 32 L1242 62 L1184 28 L1160 57 L1127 23 L1090 24 L1032 18 L980 45 L949 21 L913 63 L883 29 L863 44 L827 38 L784 88 L725 54 L704 70 L642 60 L617 67 L559 59 L538 88 L489 54 L466 56 L429 50 L385 53 L336 47 L316 83 L281 49 L260 69 L201 53 L177 63 L121 55 L99 66 L74 54 L31 64 L0 48 Z';
const ROOTS = ['M215 60 c -5 9 0 19 5 29', 'M582 68 c -3 16 6 33 -6 50', 'M460 60 c 3 17 -6 35 5 53', 'M1152 33 c 8 7 -1 14 4 21', 'M226 59 c 8 12 1 24 -4 36', 'M768 56 c 8 11 0 22 4 34', 'M496 63 c -2 19 -3 39 0 59', 'M504 63 c 8 10 5 21 -1 32', 'M99 63 c 0 7 5 14 -2 21'];
const CRUMBS = [[416, 92, 7], [725, 84, 5], [766, 72, 4], [229, 77, 6], [422, 80, 4], [1008, 89, 7], [23, 85, 5], [1337, 72, 3], [815, 95, 4], [999, 75, 6], [1322, 80, 3], [830, 84, 6], [193, 93, 4], [368, 74, 3], [329, 88, 6], [1363, 74, 7], [1240, 85, 5], [339, 87, 7], [288, 70, 3], [1350, 73, 7], [305, 83, 4], [452, 70, 5], [455, 79, 7], [512, 94, 7], [687, 78, 7], [878, 96, 4]] as const;
export function Crack({ bottom = false }: { bottom?: boolean }) {
  return (
    <svg className={css.crack} data-bottom={bottom || undefined} viewBox="0 0 1440 110" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path d={RIM} transform="translate(0 14)" fill={v('--night-900')} opacity="0.4" />
      <path d={RIM} transform="translate(0 7)" fill={v('--earth-300')} />
      <g stroke={v('--wood-800')} strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.8">{ROOTS.map((r) => <path key={r} d={r} />)}</g>
      <path d={RIM} fill="currentColor" />
      {!bottom && CRUMBS.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill={v(i % 3 ? '--earth-300' : '--wood-600')} />)}
    </svg>
  );
}

/** A tunnel through the soil: a packed-earth rim, then the dark hollow, so it joins the den without a seam. */
function Tunnel({ out = false, d }: { out?: boolean; d: string }) {
  return (
    <svg className={out ? css.tunnelOut : css.tunnelIn} viewBox={out ? '0 0 160 900' : '0 0 300 900'} preserveAspectRatio={out ? 'xMidYMin meet' : 'xMidYMax meet'} focusable="false">
      <path d={d} stroke={v('--earth-300')} strokeOpacity="0.45" strokeWidth="76" fill="none" strokeLinecap="round" />
      <path d={d} stroke={v('--wood-800')} strokeWidth="62" fill="none" strokeLinecap="round" />
      <path d={d} stroke={v('--ink-900')} strokeOpacity="0.4" strokeWidth="62" fill="none" strokeLinecap="round" />
      <path d={d} stroke={v('--ink-900')} strokeOpacity="0.25" strokeWidth="26" fill="none" strokeLinecap="round" />
    </svg>
  );
}

function Soil() {
  return (
    <svg className={css.soil} viewBox="0 0 1440 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      {/* strata: wavy layers of earth */}
      <path d="M0 150 C 240 120 480 180 720 150 C 960 120 1200 170 1440 140 V420 H0 Z" fill={v('--earth-700')} opacity="0.35" />
      <path d="M0 250 C 260 220 520 280 760 246 C 1000 214 1220 270 1440 240 V420 H0 Z" fill={v('--wood-800')} opacity="0.35" />
      <path d="M0 340 C 300 312 560 370 820 340 C 1060 312 1260 360 1440 334 V420 H0 Z" fill={v('--wood-800')} opacity="0.45" />
      <g stroke={v('--earth-300')} strokeWidth="2" strokeDasharray="2 14" strokeLinecap="round" opacity="0.22" fill="none">
        <path d="M0 200 C 300 180 600 220 900 196 C 1140 178 1300 206 1440 192" /><path d="M0 300 C 280 280 560 318 860 292 C 1120 270 1300 302 1440 288" />
      </g>
      {PEBBLES.map(([x, y, rx, ry], i) => (
        <g key={i}><ellipse cx={x} cy={y} rx={rx} ry={ry} fill={v(i % 2 ? '--stone-500' : '--stone-300')} /><ellipse cx={x - rx * 0.3} cy={y - ry * 0.35} rx={rx * 0.35} ry={ry * 0.25} fill={v('--white')} opacity="0.4" /></g>
      ))}
      {/* a fossil snail shell, just for fun */}
      <g transform="translate(250 360) rotate(-12)" fill="none" stroke={v('--earth-300')} strokeWidth="3" strokeLinecap="round" opacity="0.55">
        <path d="M0 0 m-14 0 a14 14 0 1 1 28 0 a10 10 0 1 1 -20 0 a6 6 0 1 1 12 0 a2.5 2.5 0 1 1 -5 0" />
      </g>
    </svg>
  );
}

export function Underground({ sectionRef, shown, onEnter }: { sectionRef: Ref<HTMLElement>; shown: boolean; onEnter(): void }) {
  const { t } = useTranslation('shell');
  return (
    <section ref={sectionRef} className={css.under} data-reveal data-shown={shown || undefined} aria-labelledby="ready-title"
      style={px({ '--_soil-a': v('--earth-500'), '--_soil-b': v('--earth-700'), '--_soil-c': v('--wood-800'), '--_night': v('--night-900'),
        '--_den-a': v('--wood-600'), '--_den-b': v('--wood-800'), '--_lamp': v('--sun-400') })}>
      <Crack />
      <Soil />
      <div className={css.life} aria-hidden="true">
        <svg className={css.roots} viewBox="0 0 1440 160" preserveAspectRatio="none" focusable="false">
          <g stroke={v('--wood-800')} strokeWidth="5" fill="none" strokeLinecap="round" opacity="0.7">
            <path d="M160 0 C 170 50 148 90 172 150" /><path d="M168 70 C 190 84 198 100 220 106" /><path d="M560 0 C 550 40 572 70 558 118" />
            <path d="M1020 0 C 1036 60 1010 96 1030 160" /><path d="M1026 90 C 1002 102 998 116 976 124" /><path d="M1320 0 C 1310 36 1332 64 1318 100" />
          </g>
        </svg>
        {GLOWWORMS.map(([x, y], i) => <span key={i} className={css.glow} style={px({ left: `${x}%`, top: `${y}%`, '--_i': i })} />)}
        {CRYSTALS.map((c, i) => (
          <svg key={i} className={css.crystal} viewBox="0 0 40 50" style={px({ left: `${c.x}%`, top: `${c.y}%`, rotate: `${c.r}deg`, scale: c.s, '--_i': i })} focusable="false">
            <path d="M20 0 L34 16 L28 48 H12 L6 16 Z" fill={v(c.c)} /><path d="M20 0 L34 16 L20 22 Z" fill={v('--white')} opacity="0.5" />
            <path d="M20 22 L28 48 H20 Z" fill={v('--night-700')} opacity="0.25" />
          </svg>
        ))}
        {BURIED.map((b, i) => (
          <span key={b.id} className={css.buried} style={px({ left: `${b.x}%`, top: `${b.y}%`, rotate: `${b.r}deg`, '--_i': i })}><StickerCut id={b.id} /></span>
        ))}
      </div>

      <div className={css.inner}>
        <div className={css.text}>
          <h2 id="ready-title" className={css.title}>{t('welcome.readyTitle')}</h2>
          <p className={css.lead}>{t('welcome.readyLead')}</p>
          <Button size="lg" variant="secondary" icon="play" onClick={onEnter}>{t('welcome.readyButton')}</Button>
        </div>
        <div className={css.denWrap} aria-hidden="true">
          <Tunnel d="M60 0 C 60 320 80 520 160 660 C 215 760 240 830 250 900" />
          <Tunnel out d="M120 0 C 120 80 80 110 80 180 V900" />
        <div className={css.den}>
          <span className={css.lamp} />
          <svg className={css.lantern} viewBox="0 0 40 70" focusable="false">
            <path d="M20 0 V14" stroke={v('--wood-800')} strokeWidth="2.5" />
            <rect x="8" y="14" width="24" height="6" rx="2" fill={v('--stone-500')} />
            <rect x="10" y="20" width="20" height="30" rx="6" fill={v('--sun-100')} opacity="0.95" /><circle cx="20" cy="36" r="6" fill={v('--sun-400')} />
            <rect x="8" y="50" width="24" height="6" rx="2" fill={v('--stone-500')} />
          </svg>
          <span className={css.friend}><CharacterRenderer character="tup" size={190} idle /></span>
          <span className={css.friend}><CharacterRenderer character="martinel" size={220} idle facing="left" /></span>
        </div>
        </div>
      </div>
      <Crack bottom />
    </section>
  );
}
