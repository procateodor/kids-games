import type { CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Button } from '@/ui/Button';
import { Icon, type IconName } from '@/ui/icons/Icon';
import { LanguageSwitch } from '@/ui/LanguageSwitch';
import { Sticker } from '@/ui/Sticker';
import { ThemeSwitch } from '@/ui/ThemeSwitch';
import pill from '@/ui/ScenePill.module.css';
import { HeroScene } from './HeroScene';
import { useSceneMotion } from './motion';
import { Cast } from './Cast';
import css from './Hero.module.css';

/*
 * The landing hero (D-098): a painted glade that follows the colour theme (day sun or night moon), the headline
 * straight on the sky's dark side, a sun-yellow „Intră în poiană”, and Țup and Martinel standing on the meadow.
 * The top bar holds the logo, glass tabs to the games, album and progress, and the theme and language pills. Painted colours are inline palette tokens; text is semantic.
 */
const FEATURES = [['check', 'welcome.featureAds'], ['offline-ready', 'welcome.featureOffline'], ['teacher', 'welcome.featureBoard']] as const satisfies ReadonlyArray<readonly [IconName, string]>;
const FLOATERS = [
  { id: 'apple/sun', x: 0, y: 62, s: 3.75, d: 0 }, { id: 'number-block/violet', x: 82, y: 2, s: 3.5, d: -1.6 }, { id: 'carrot/mint', x: 92, y: 46, s: 3.25, d: -2.4 },
];
const NAV = [['/jocuri', 'nav.games', 'play'], ['/album', 'nav.album', 'sticker'], ['/progres', 'nav.progress', 'star']] as const satisfies ReadonlyArray<readonly [string, string, IconName]>;
const HEDGE_LIGHTS = [[34, 77, 6], [437, 62, 6], [962, 68, 11], [813, 69, 6], [1159, 76, 7], [1382, 64, 8], [178, 65, 8], [31, 69, 12], [241, 60, 7], [206, 56, 6], [952, 71, 7], [1396, 73, 7], [916, 72, 7], [268, 69, 11], [785, 59, 9], [861, 62, 6], [552, 74, 8], [40, 62, 7], [807, 75, 11], [1181, 59, 6], [299, 62, 9], [528, 56, 12], [1249, 66, 12], [606, 68, 6], [152, 58, 7], [1193, 76, 7], [31, 75, 8], [761, 75, 9], [260, 74, 9], [1176, 60, 12], [790, 61, 11], [315, 65, 7], [1250, 63, 11], [388, 61, 11], [1288, 73, 7], [1406, 68, 9], [1236, 58, 9], [97, 59, 6], [79, 72, 8], [488, 78, 9], [526, 69, 12], [1221, 71, 8], [1065, 61, 11], [140, 60, 7], [981, 73, 11], [1261, 75, 6]] as const;
const px = (o: Record<string, string | number>) => o as CSSProperties;

function Title() {
  const { t } = useTranslation('shell');
  const full = t('welcome.title');
  const m = /^(.*?)(Poiana\W*)$/u.exec(full);
  const lead = m ? m[1]! : '';
  const name = m ? m[2]! : full;
  return (
    <h1 id="welcome-title" className={css.title} aria-label={full}>
      {lead && <span className={css.titleLead}>{lead}</span>}
      <span className={css.brand} style={px({ '--_c': 'var(--sun-400)', '--_e': 'var(--carrot-700)' })}>
        {[...name].map((ch, i) => <span key={i} className={css.letter} style={px({ '--_i': i })}>{ch}</span>)}
      </span>
    </h1>
  );
}

export function Hero({ onEnter, onNavigate }: { onEnter(): void; onNavigate(): void }) {
  const { t } = useTranslation('shell');
  const stage = useSceneMotion<HTMLElement>();

  return (
    <section ref={stage} className={css.hero} aria-labelledby="welcome-title">
      <HeroScene />

      <div className={css.bar}>
        <div className={css.start}>
          <span className={css.logo}>
            <svg viewBox="0 0 32 32" width="34" height="34" aria-hidden="true" focusable="false">
              <path d="M6 26 C 6 12 14 5 27 5 C 27 18 20 26 6 26 Z" fill="var(--grass-400)" />
              <path d="M6 26 C 12 20 17 15 22 10" stroke="var(--grass-700)" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            </svg>
            Poiana
          </span>
          <nav className={`${pill.pill} ${css.nav}`} aria-label={t('nav.label')}>
            {NAV.map(([to, key, icon]) => (
              <Link key={to} to={to} className={`${pill.text} ${css.tab}`} onClick={onNavigate}><Icon name={icon} size={18} />{t(key)}</Link>
            ))}
          </nav>
        </div>
        <div className={css.pickers}>
          <ThemeSwitch variant="pill" />
          <LanguageSwitch variant="pill" />
        </div>
      </div>

      <div className={css.content}>
        <div className={css.copy}>
          <p className={css.eyebrow}><Icon name="star" size={18} />{t('welcome.eyebrow')}</p>
          <Title />
          <p className={css.lead}>{t('welcome.lead')}</p>
          <div className={css.actions}>
            <Button size="lg" variant="secondary" icon="play" className={css.enter} autoFocus onClick={onEnter}>{t('welcome.enter')}</Button>
          </div>
          <ul className={css.features}>
            {FEATURES.map(([icon, key]) => <li key={key}><Icon name={icon} size={18} />{t(key)}</li>)}
          </ul>
        </div>

        <div className={css.cast} aria-hidden="true">
          <div className={css.floaters}>
            {FLOATERS.map((f) => (
              <span key={f.id} className={css.floater} style={px({ left: `${f.x}%`, top: `${f.y}%`, width: `${f.s}rem`, '--_d': `${f.d}s` })}>
                <Sticker id={f.id} size="fill" />
              </span>
            ))}
          </div>
          <Cast />
        </div>
      </div>

      {/* the glade ends in a hedge of round bushes that the games' meadow grows out of; it grows taller as the page scrolls */}
      <svg className={css.wave} viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <path className={css.bush} d="M0 120 V70 Q48 22 97 70 Q144 22 191 70 Q240 20 289 70 Q331 30 374 70 Q421 20 469 70 Q518 16 568 70 Q609 31 651 70 Q695 22 740 70 Q781 32 822 70 Q873 19 924 70 Q964 16 1005 70 Q1051 17 1097 70 Q1147 22 1197 70 Q1247 17 1297 70 Q1346 31 1396 70 Q1418 36 1440 70 V120 Z" fill="var(--grass-700)" />
        <path className={css.bush} d="M0 120 V84 Q30 60 61 84 Q94 61 127 84 Q166 55 206 84 Q248 62 290 84 Q325 48 360 84 Q399 48 438 84 Q476 56 514 84 Q554 55 594 84 Q631 53 669 84 Q709 62 750 84 Q787 60 824 84 Q860 54 897 84 Q928 45 959 84 Q994 54 1029 84 Q1067 55 1105 84 Q1135 53 1165 84 Q1204 60 1243 84 Q1279 59 1315 84 Q1349 59 1384 84 Q1412 50 1440 84 V120 Z" fill="var(--grass-500)" />
        <g className={css.bushLights} fill="var(--grass-400)">
          {HEDGE_LIGHTS.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} />)}
        </g>
        <path d="M0 120 V100 C 240 86 480 84 720 96 C 960 108 1200 106 1440 92 V120 Z" fill="currentColor" />
      </svg>
    </section>
  );
}
