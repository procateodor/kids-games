import type { CSSProperties } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useSettings } from '@/platform/settings/settingsStore';
import { useLocale } from '@/platform/i18n/useLocale';
import { games, levelIndex, levelsOf } from '@/platform/catalog/catalog';
import { Sticker } from '@/ui/Sticker';
import { GameTile } from './Welcome/GameTile';
import { AlbumScene, BalanceScene, PathScene } from './Welcome/scenes';
import { useInView } from './Welcome/motion';
import { Hero } from './Welcome/Hero';
import { Hills } from './Welcome/Hills';
import { Footer } from './Welcome/Footer';
import { News } from './Welcome/News';
import { MeadowDecor, MeadowGround } from './Welcome/MeadowDecor';
import { Gift, Offline, Rocket, Shield } from './Welcome/Illustrations';
import { Aurora } from './Welcome/Aurora';
import { TiltCard } from './Welcome/TiltCard';
import { Underground } from './Welcome/Underground';
import css from './Welcome.module.css';

// The platform build has adult accounts, so it does not promise "no accounts"; neither line mentions them before the
// adult gate (doc 13 Phase 14 §13).
const BENEFITS = [
  [Rocket, 'welcome.benefit1', 'welcome.benefit1Title', '--sun-100', '--sun-400', '--carrot-500'],
  [Shield, 'welcome.benefit2', 'welcome.benefit2Title', '--violet-100', '--violet-300', '--violet-600'],
  [Offline, 'welcome.benefit3', 'welcome.benefit3Title', '--success-tint', '--grass-400', '--water-600'],
] as const;

/** Each engine's diorama and the darker edge of its cover colour (painted art, doc 03 §7). */
const SCENES: Record<string, () => React.JSX.Element> = { 'grid-navigation': PathScene, 'number-balance': BalanceScene };
const EDGE: Record<string, string> = { '--grass-400': '--grass-700', '--sky-200': '--water-600' };

/** Subjects the plan lists for engines that have not shipped (doc 04 §2); tint and ink are palette pairs. */
const COMING = [
  ['siruri-numerice', '--sky-100', '--dir-up', '--sun-400', '--water-400'], ['limba-romana', '--retry-tint', '--apple-500', '--sun-100', '--carrot-500'],
  ['modele-secvente', '--violet-100', '--violet-500', '--grass-400', '--violet-300'],
] as const;

/** Twinkling sparkles in the violet band: x %, y %, size px. */
const SPARKLES = [[4, 12, 14], [12, 70, 10], [21, 30, 18], [33, 88, 12], [46, 8, 10], [58, 92, 14], [69, 18, 16], [80, 80, 10], [91, 34, 18], [97, 88, 12]] as const;

/** Every level's sticker once, in level order: the parade under the games. */
const PARADE = levelIndex.map((l) => l.sticker);


/**
 * The landing (doc 04 §1, extended — DECISIONS.md D-098): what Poiana is, the games as places to step into, the
 * stickers to collect and, for the grown-ups, why it is safe. „Intră în poiană” keeps its focus on mount and its
 * meaning: it marks the welcome as seen and opens the library; a tile opens its game's page.
 */
export function Welcome() {
  const { t } = useTranslation(['shell', 'common', 'library']);
  const { p } = useLocale();
  const navigate = useNavigate();
  const set = useSettings((s) => s.set);
  const markSeen = () => set('welcomed', true);
  const enter = () => { markSeen(); navigate('/jocuri', { replace: true }); };

  const [gamesRef, gamesShown] = useInView<HTMLElement>();
  const [paradeRef, paradeShown] = useInView<HTMLElement>();
  const [paradeLive, paradeInView] = useInView<HTMLDivElement>({ live: true, margin: '0px' });
  const [adultsRef, adultsShown] = useInView<HTMLElement>();
  const [readyRef, readyShown] = useInView<HTMLElement>();
  const [comingRef, comingShown] = useInView<HTMLElement>();

  const ordered = [...games].sort((a, b) => a.order - b.order);

  return (
    <div className={css.root}>
      <main className={css.page}>
        <Hero onEnter={enter} onNavigate={markSeen} />
        <div className={css.meadow}>
        <MeadowGround />
        <MeadowDecor />
        <div className={css.main}>
        {/* ---------- Games ---------- */}
        <section id="jocuri" ref={gamesRef} className={css.section} data-reveal data-shown={gamesShown || undefined} aria-labelledby="games-title">
          <header className={css.sectionHead}>
            <p className={css.eyebrow} style={{ '--_tint': 'var(--violet-100)', '--_ink': 'var(--violet-700)' } as CSSProperties}>{t('welcome.gamesEyebrow')}</p>
            <h2 id="games-title" className={css.h2}>{t('welcome.gamesTitle')}</h2>
            <p className={css.sectionLead}>{t('welcome.gamesLead')}</p>
          </header>
          <div className={css.tiles}>
            {ordered.map((g, i) => {
              const Scene = SCENES[g.engine] ?? PathScene;
              const ages = [...new Set(g.bands.map((b) => b.ageBand))].map((a) => t(`common:age.${a}`));
              return (
                <GameTile key={g.id} index={i} to={`/jocuri/${g.id}`} title={p(g.title)} tagline={p(g.tagline)} open={t('welcome.tileOpen')}
                  chips={[...ages, t('common:count.level', { count: levelsOf(g.id).length })]}
                  face={g.cover.background} edge={EDGE[g.cover.background] ?? '--ink-500'} scene={<Scene />} onOpen={markSeen} />
              );
            })}
            <GameTile index={ordered.length} to="/album" title={t('welcome.albumTitle')} tagline={t('welcome.albumTagline')} open={t('welcome.tileOpen')}
              chips={[t('common:count.sticker', { count: PARADE.length })]} face="--ear-pink" edge="--dir-left" scene={<AlbumScene />} onOpen={markSeen} />
          </div>
        </section>
        </div>
        </div>
        <Hills above="var(--surface-meadow)" below="var(--violet-700)" layers={['var(--violet-300)', 'var(--violet-500)']} stars />

        {/* ---------- Sticker parade: a full-width band, two rows sliding opposite ways ---------- */}
        <section ref={paradeRef} className={`${css.section} ${css.parade}`} data-reveal data-shown={paradeShown || undefined} aria-labelledby="parade-title"
          style={{ '--_band-a': 'var(--violet-700)', '--_band-b': 'var(--violet-500)' } as CSSProperties}>
          <span className={css.sparkles} aria-hidden="true">
            {SPARKLES.map(([x, y, sz], i) => (
              <svg key={i} viewBox="-10 -10 20 20" style={{ left: `${x}%`, top: `${y}%`, width: sz, '--_i': i } as CSSProperties} focusable="false">
                <path d="M0 -9 L2.2 -2.2 L9 0 L2.2 2.2 L0 9 L-2.2 2.2 L-9 0 L-2.2 -2.2 Z" fill="var(--sun-100)" />
              </svg>
            ))}
          </span>
          <header className={css.sectionHead}>
            <p className={`${css.eyebrow} ${css.eyebrowGlass}`}>{t('welcome.paradeEyebrow')}</p>
            <h2 id="parade-title" className={`${css.h2} ${css.onBand}`}>{t('welcome.paradeTitle', { levels: t('common:count.level', { count: levelIndex.length }) })}</h2>
          </header>
          <div ref={paradeLive} className={css.marquee} data-live={paradeInView || undefined} aria-hidden="true">
            {[PARADE, [...PARADE].reverse()].map((row, r) => (
              <div key={r} className={css.track} data-reverse={r === 1 || undefined}>
                {[...row, ...row].map((id, i) => (
                  <span key={i} className={css.paradeItem} style={{ '--_tilt': `${((i * 37 + r * 11) % 13) - 6}deg` } as CSSProperties}>
                    <Sticker id={id} size="fill" />
                  </span>
                ))}
              </div>
            ))}
          </div>
        </section>
        <Hills above="var(--violet-500)" below="var(--surface-page)" layers={['var(--violet-300)']} flip />

        <div className={css.lounge}>
        <Aurora />
        <div className={css.main}>
        {/* ---------- For grown-ups ---------- */}
        <section ref={adultsRef} className={css.section} data-reveal data-shown={adultsShown || undefined} aria-labelledby="adults-title">
          <header className={css.sectionHead}>
            <p className={css.eyebrow} style={{ '--_tint': 'var(--success-tint)', '--_ink': 'var(--success-ink)' } as CSSProperties}>{t('welcome.adultsEyebrow')}</p>
            <h2 id="adults-title" className={css.h2}>{t('welcome.adultsTitle')}</h2>
          </header>
          <ul className={css.benefits}>
            {BENEFITS.map(([Art, key, title, tint, g1, g2], i) => (
              <TiltCard key={key} style={{ '--_i': i, '--_tint': `var(${tint})`, '--_g1': `var(${g1})`, '--_g2': `var(${g2})` } as CSSProperties}>
                <span className={css.spot} aria-hidden="true" />
                <span className={css.num} aria-hidden="true">{`0${i + 1}`}</span>
                <span className={css.illus}><Art /></span>
                <h3 className={css.benefitTitle}>{t(title)}</h3>
                <p className={css.benefitText}>{t(key)}</p>
              </TiltCard>
            ))}
          </ul>
        </section>


        </div>
        </div>

        {/* ---------- „Gata de joacă?”: a peek under the glade; a tunnel leads down to the den and on, under the next sections, into the footer's burrow ---------- */}
        <Underground sectionRef={readyRef} shown={readyShown} onEnter={enter} />

        {/* ---------- Coming next and news share one backdrop with floating shapes ---------- */}
        <div className={css.lounge}>
        <Aurora />
        <div className={css.main}>
        {/* ---------- Coming next: the subjects the plan lists for future engines; nothing is collected ---------- */}
        <section ref={comingRef} className={css.section} data-reveal data-shown={comingShown || undefined} aria-labelledby="coming-title">
          <header className={css.sectionHead}>
            <p className={css.eyebrow} style={{ '--_tint': 'var(--sun-100)', '--_ink': 'var(--warning-ink)' } as CSSProperties}>{t('welcome.comingEyebrow')}</p>
            <h2 id="coming-title" className={css.h2}>{t('welcome.comingTitle')}</h2>
            <p className={css.sectionLead}>{t('welcome.comingLead')}</p>
          </header>
          <ul className={css.coming}>
            {COMING.map(([subject, tint, box, ribbon, g2], i) => (
              <TiltCard key={subject} style={{ '--_i': i, '--_tint': `var(${tint})`, '--_g1': `var(${box})`, '--_g2': `var(${g2})` } as CSSProperties}>
                <span className={css.spot} aria-hidden="true" />
                <span className={`${css.illus} ${css.building}`}><Gift box={box} ribbon={ribbon} delay={i * -1.6} /></span>
                <h3 className={css.benefitTitle}>{t(`common:subject.${subject}`)}</h3>
                <p className={css.comingHint}>{t(`welcome.comingHint${i + 1}` as 'welcome.comingHint1')}</p>
              </TiltCard>
            ))}
          </ul>
        </section>

        {/* ---------- News: same heading style as „Ce urmează”; nothing is sent or kept (D-098). Not in the account
             build, where nothing before the adult gate may ask for an address or mention accounts (D-100). ---------- */}
        {import.meta.env.VITE_PLATFORM !== 'on' && (
          <News head={{ section: css.sectionHead, eyebrow: css.eyebrow, h2: css.h2, lead: css.sectionLead }} />
        )}
        </div>
        </div>

      </main>
      <Footer onNavigate={markSeen} />
    </div>
  );
}
