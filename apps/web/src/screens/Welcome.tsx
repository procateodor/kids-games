import { lazy, Suspense, useCallback, useEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useSettings } from '@/platform/settings/settingsStore';
import { useLocale } from '@/platform/i18n/useLocale';
import { useDocumentTitle } from '@/ui/useDocumentTitle';
import { Icon } from '@/ui/icons/Icon';
import { buttonClass } from '@/ui/Button';
import { PlayPauseButton, playPauseCorner } from '@/ui/PlayPause';
import { games, levelIndex, levelsOf } from '@/platform/catalog/catalog';
import { GameTile } from './Welcome/GameTile';
import { Diorama, DIORAMA_PERIOD, loadDioramas } from './Welcome/Diorama';
import { edgeOf } from './Library/gameArt';
import { useInView, useStagedMount } from './Welcome/motion';
import { Hero } from './Welcome/Hero';
import { Hills } from './Welcome/Hills';
import { Footer } from './Welcome/Footer';
import { News } from './Welcome/News';
import { MeadowDecor, MeadowGround } from './Welcome/MeadowDecor';
import { StickerLine, StickerStrip, StickerSymbols, StickerUse } from './Welcome/Illustrations';
import type { PictureName } from './Welcome/Pictures';
import { Aurora } from './Welcome/Aurora';
import { TiltCard, useTiltBand } from './Welcome/TiltCard';
import { Underground } from './Welcome/Underground';
import css from './Welcome.module.css';

// The platform build has adult accounts, so it does not promise "no accounts"; neither line mentions them before the
// adult gate (doc 13 Phase 14 §13).
const BENEFITS = [
  ['tap', 'welcome.benefit1', 'welcome.benefit1Title', '--sun-100', '--sun-400', '--carrot-500'],
  ['calm', 'welcome.benefit2', 'welcome.benefit2Title', '--violet-100', '--violet-300', '--violet-600'],
  ['offline', 'welcome.benefit3', 'welcome.benefit3Title', '--success-tint', '--grass-400', '--water-600'],
] as const;

/** The cards' pictures live far below the fold, so they come in their own chunk (requested as the landing mounts). */
const loadPictures = () => import('./Welcome/Pictures');
const Picture = lazy(loadPictures);
/** Each picture's proportions, so its pane keeps its size while the chunk arrives (no shift). */
const RATIO: Record<PictureName, string> = { tap: '200 / 170', calm: '160 / 120', offline: '160 / 120', sequence: '232 / 114', syllables: '232 / 114', pattern: '232 / 114' };

/** „Ce exersează copiii”: three of the games, each with the picture of what it practises, its pane tint and the edge's
 * two colours. (It was „Nou în poiană — Trei jocuri noi” in R5; these games are in the Games section above, so the
 * section now says what a child does in each instead of calling them new.) */
const COMING = [
  ['pietrele-lui-tup', 'sequence', '--sky-100', '--dir-up', '--water-400'], ['margelele-lui-martinel', 'pattern', '--violet-100', '--violet-500', '--violet-300'],
  ['cuvintele-ilincai', 'syllables', '--retry-tint', '--apple-500', '--carrot-500'],
] as const;

/** Twinkling sparkles in the violet band: x %, y %, size px. */
const SPARKLES = [[4, 12, 14], [12, 70, 10], [21, 30, 18], [33, 88, 12], [46, 8, 10], [58, 92, 14], [69, 18, 16], [80, 80, 10], [91, 34, 18], [97, 88, 12]] as const;

/**
 * Every level's sticker once, interleaved so that no motif comes back within `gap` neighbours (the row loops, so the
 * check wraps around) and neighbouring backgrounds differ: level order would repeat paw, apple, block… every five.
 */
function interleave(ids: string[], gap = 6): string[] {
  const motif = (id: string) => id.split('/')[0] ?? '';
  const bg = (id: string) => id.split('/')[1] ?? '';
  const kinds = [...new Set(ids.map(motif))];
  const left = new Map(kinds.map((m) => [m, ids.filter((id) => motif(id) === m)]));
  const out: string[] = [];
  const fits = (m: string) => ![...out.slice(-gap), ...out.slice(0, Math.max(0, out.length + gap - ids.length + 1))].some((id) => motif(id) === m);
  const place = (): boolean => {
    if (out.length === ids.length) return true;
    const round = Math.floor(out.length / kinds.length);
    const rank = (m: string) => (kinds.indexOf(m) * 7 + round * 3) % kinds.length;
    const size = (m: string) => left.get(m)?.length ?? 0;
    for (const m of kinds.filter((k) => size(k) && fits(k)).sort((a, b) => size(b) - size(a) || rank(a) - rank(b))) {
      const q = left.get(m) ?? [];
      const recent = out.slice(-2).map(bg);
      const i = Math.max(0, q.findIndex((id) => !recent.includes(bg(id))));
      out.push(...q.splice(i, 1));
      if (place()) return true;
      q.splice(i, 0, out.pop() ?? '');
    }
    return false;
  };
  return place() ? out : ids;
}
const PARADE = levelIndex.map((l) => l.sticker);
const ROW = interleave(PARADE);
/** The second row runs the other way, half a row out of step, so the two rows never pair the same stickers. */
const ROWS = [ROW, [...ROW.slice(ROW.length / 2), ...ROW.slice(0, ROW.length / 2)].reverse()];
/** How a sticker hangs on its pin (degrees), the same in both copies of a row so the loop has no seam. */
const tilt = (i: number, row: number) => (((i % ROW.length) * 37 + row * 11) % 13) - 6;

/** Whether a media query matches, following changes (false where matchMedia is missing, as in tests). */
function useMedia(query: string) {
  const [matches, setMatches] = useState(() => typeof window.matchMedia === 'function' && window.matchMedia(query).matches);
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia(query);
    const on = () => setMatches(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [query]);
  return matches;
}

/**
 * A card's picture pane. Its loops run only while this picture itself is on screen (not the whole list: on a phone a
 * sliver of the list would otherwise run every picture's loops, D-101).
 */
function Pane({ name }: { name: PictureName }) {
  const [ref, live] = useInView<HTMLSpanElement>({ live: true, margin: '0px' });
  const hold = <span className={css.hold} style={{ aspectRatio: RATIO[name] }} />;
  return <span ref={ref} className={css.illus} data-live={live || undefined}><Suspense fallback={hold}><Picture name={name} /></Suspense></span>;
}

/** A washing-line post of the sticker band (phones): a palette wood colour, so it is set here, not in the stylesheet. */
const POST = { background: 'linear-gradient(90deg, var(--wood-400) 0 40%, var(--wood-600) 40%)' } as CSSProperties;

/**
 * The landing (doc 04 §1, extended — DECISIONS.md D-098): what Poiana is, the games as places to step into, the
 * stickers to collect and, for the grown-ups, why it is safe. „Intră în poiană” takes no focus on mount (the page opens
 * at its top, with the skip link first for the keyboard: it jumps past the top bar to the headline) and keeps its
 * meaning: it marks the welcome as seen and opens the library; a tile opens its game's page.
 */
export function Welcome() {
  const { t } = useTranslation(['shell', 'common', 'library']);
  const { p } = useLocale();
  const navigate = useNavigate();
  useDocumentTitle(t('common:app.title'));
  const set = useSettings((s) => s.set);
  const markSeen = () => set('welcomed', true);
  const enter = () => { markSeen(); navigate('/jocuri/', { replace: true }); };

  const [gamesRef, gamesShown] = useInView<HTMLElement>();
  const [paradeRef, paradeShown] = useInView<HTMLElement>();
  const [paradeLive, paradeInView] = useInView<HTMLElement>({ live: true, margin: '0px' });
  const paradeRefs = useCallback((el: HTMLElement | null) => { paradeRef(el); paradeLive(el); }, [paradeRef, paradeLive]);
  const paradeTilt = useTiltBand<HTMLDivElement>(10);
  // A mouse or pen gets one element per sticker (each leans towards it); touch screens get one pre-built SVG strip per
  // row (a <use> per sticker), which is about a tenth of the elements. Phones show one row.
  const fine = useMedia('(hover: hover) and (pointer: fine)');
  const narrow = useMedia('(max-width: 599px)');
  const [paused, setPaused] = useState(false);
  const lifted = useRef<{ el: Element; timer: number } | null>(null);
  useEffect(() => () => { if (lifted.current) window.clearTimeout(lifted.current.timer); }, []);
  /** A tap on the band: the sticker under the finger lifts on its pin; on a touch screen the band also stops (or goes on). */
  const tapBand = (e: MouseEvent<HTMLDivElement>) => {
    if (!fine) setPaused((p) => !p);
    const target = e.target instanceof Element ? e.target : null;
    let hit = target?.closest('[data-tilt]') ?? null;
    const strip = target?.closest(`.${css.strip}`);
    if (!hit && strip) {
      const r = strip.getBoundingClientRect();
      const slot = Math.floor((((e.clientX - r.left) / r.width) * 2 * ROW.length) % ROW.length);
      hit = strip.querySelector(`[data-i="${slot}"]`);
    }
    if (!hit) return;
    if (lifted.current) { window.clearTimeout(lifted.current.timer); lifted.current.el.removeAttribute('data-lift'); }
    // In the touch strip the stickers are <use>s, painted in document order: the tapped one moves last, so its lift is
    // drawn over its neighbours, and lifts on the next frame, so its transition runs from where it hung.
    if (hit instanceof SVGElement) { hit.parentNode?.appendChild(hit); requestAnimationFrame(() => hit.setAttribute('data-lift', '')); }
    else hit.setAttribute('data-lift', '');
    lifted.current = { el: hit, timer: window.setTimeout(() => { hit.removeAttribute('data-lift'); lifted.current = null; }, 900) };
  };
  /** The skip link moves focus to the headline without touching the address (the router owns it). */
  const skip = (e: MouseEvent<HTMLAnchorElement>) => {
    const title = document.getElementById('welcome-title');
    if (!title) return;
    e.preventDefault();
    title.tabIndex = -1;
    title.focus();
  };
  const [adultsRef, adultsShown] = useInView<HTMLElement>();
  // On phones „Ce exersează copiii” is a row to swipe; the row then takes keyboard focus, so it can be scrolled without a pointer,
  // and the dots under it follow the card in view (and take a tap to another card).
  const comingSwipe = narrow;
  const comingRow = useRef<HTMLUListElement>(null);
  const [comingAt, setComingAt] = useState(0);
  const comingStep = () => {
    const el = comingRow.current;
    return el ? Math.max(1, el.scrollWidth - el.clientWidth) / (COMING.length - 1) : 1;
  };
  const followComing = () => { const el = comingRow.current; if (el) setComingAt(Math.round(el.scrollLeft / comingStep())); };
  const showComing = (i: number) => {
    const reducedMotion = document.documentElement.dataset.reducedMotion === 'true';
    comingRow.current?.scrollTo({ left: i * comingStep(), behavior: reducedMotion ? 'auto' : 'smooth' });
  };
  const [readyRef, readyShown] = useInView<HTMLElement>();
  const [comingRef, comingShown] = useInView<HTMLElement>();

  const ordered = [...games].sort((a, b) => a.order - b.order);
  const stage = useStagedMount(6);
  // The looping keyframes of the pictures below the hero arrive in their own chunk (landingMotion.ts, D-101), and so
  // do the games' dioramas and the cards' pictures.
  useEffect(() => {
    void import('./Welcome/landingMotion').then((m) => m.installLandingMotion());
    void loadPictures(); void loadDioramas().catch(() => {});
  }, []);

  return (
    <div className={css.root}>
      <a className={css.skip} href="#welcome-title" onClick={skip}>{t('welcome.skip')}</a>
      <main className={css.page}>
        <Hero onEnter={enter} onNavigate={markSeen} />
        {stage > 0 && <div className={css.meadow}>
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
              const ages = [...new Set(g.bands.map((b) => b.ageBand))].map((a) => t(`common:age.${a}`));
              return (
                <GameTile key={g.id} index={i} to={`/jocuri/${g.id}/`} title={p(g.title)} tagline={p(g.tagline)} open={t('welcome.tileOpen')}
                  chips={[...ages, t('common:count.level', { count: levelsOf(g.id).length })]}
                  face={g.cover.background} edge={edgeOf(g.cover.background)} scene={<Diorama kind={g.engine} />} period={DIORAMA_PERIOD[g.engine]} onOpen={markSeen} />
              );
            })}
            <GameTile index={ordered.length} to="/album/" title={t('welcome.albumTitle')} tagline={t('welcome.albumTagline')} open={t('welcome.tileOpen')}
              chips={[t('common:count.sticker', { count: PARADE.length })]} face="--ear-pink" edge="--dir-left" scene={<Diorama kind="album" />} period={DIORAMA_PERIOD.album} onOpen={markSeen} />
          </div>
          {/* the whole library, centred under the tiles (product owner) */}
          <Link to="/jocuri/" className={`${buttonClass('secondary', 'md')} ${css.allGames}`} onClick={markSeen}>{t('welcome.gamesAll')}<Icon name="next" size={20} /></Link>
        </section>
        </div>
        {/* the band's own foot: its grass texture runs on behind the hills (R5) */}
        <Hills above="transparent" below="var(--violet-700)" layers={['var(--violet-300)', 'var(--violet-500)']} stars />
        </div>}
        {stage > 1 && <>

        {/* ---------- Sticker parade: a classroom washing line across a violet band; two rows slide opposite ways (one on
             phones); a tap stops it, so does the pause button (WCAG 2.2.2) and, for a mouse, hovering ---------- */}
        <section ref={paradeRefs} className={`${css.section} ${css.parade}`} data-reveal data-shown={paradeShown || undefined}
          data-live={paradeInView || undefined} data-paused={paused || undefined} aria-labelledby="parade-title"
          style={{ '--_band-a': 'var(--violet-700)', '--_band-b': 'var(--violet-500)', '--_line': 'var(--wood-400)' } as CSSProperties}>
          <span className={css.sparkles} aria-hidden="true">
            {SPARKLES.map(([x, y, sz], i) => (
              <span key={i} className={css.sparkle} style={{ left: `${x}%`, top: `${y}%`, width: sz }}>
                <svg viewBox="-10 -10 20 20" focusable="false">
                  <path d="M0 -9 L2.2 -2.2 L9 0 L2.2 2.2 L0 9 L-2.2 2.2 L-9 0 L-2.2 -2.2 Z" fill="var(--sun-100)" />
                </svg>
              </span>
            ))}
          </span>
          <header className={css.sectionHead}>
            <p className={`${css.eyebrow} ${css.eyebrowGlass}`}>{t('welcome.paradeEyebrow')}</p>
            <h2 id="parade-title" className={`${css.h2} ${css.onBand}`}>{t('welcome.paradeTitle', { levels: t('common:count.level', { count: levelIndex.length }) })}</h2>
          </header>
          {/* a tap on the band is for fingers (the band is hidden from assistive tech); the pause button is the keyboard's way.
               On phones the line runs between two posts. */}
          <div className={css.band}>
          <div className={css.marquee} aria-hidden="true" onClick={tapBand}>
            <StickerSymbols prefix="parade" pin />
            <div ref={paradeTilt} className={css.rows}>
              {(narrow ? ROWS.slice(0, 1) : ROWS).map((row, r) => (
                <div key={r} className={css.track} data-reverse={r === 1 || undefined}>
                  {fine ? <>
                    <StickerLine count={row.length * 2} className={css.line} />
                    {[...row, ...row].map((id, i) => (
                      <span key={i} className={css.paradeItem} data-tilt style={{ '--_tilt': `${tilt(i, r)}deg` } as CSSProperties}>
                        <span className={css.paradeFace}><StickerUse id={id} prefix="parade" /></span>
                      </span>
                    ))}
                  </> : <StickerStrip ids={row} prefix="parade" row={r} tilt={(i) => tilt(i, r)} className={css.strip} />}
                </div>
              ))}
            </div>
          </div>
          <span className={css.post} style={POST} aria-hidden="true" />
          <span className={css.post} style={POST} aria-hidden="true" />
          </div>
          {/* play/pause at the band's bottom right, inset from the window's edge: the hero's disc, in the same place (product owner) */}
          <PlayPauseButton stopped={paused} pressed={paused} label={t('welcome.paradePause')} className={`${playPauseCorner} ${css.pause}`} onClick={() => setPaused((p) => !p)} />
        </section>
        <Hills above="var(--violet-500)" below="var(--surface-page)" layers={['var(--violet-300)']} flip />
        </>}

        {stage > 2 && <div className={`${css.lounge} ${css.adults}`}>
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
              <TiltCard key={key} className={css.card} style={{ '--_i': i, '--_tint': `var(${tint})`, '--_g1': `var(${g1})`, '--_g2': `var(${g2})` } as CSSProperties}>
                <span className={css.spot} aria-hidden="true" />
                <Pane name={Art} />
                <h3 className={css.benefitTitle}>{t(title)}</h3>
                <p className={css.benefitText}>{t(key)}</p>
              </TiltCard>
            ))}
          </ul>
        </section>


        </div>
        </div>}

        {/* ---------- „Gata de joacă?”: a peek under the glade, right after the grown-ups' section, torn open at its top
             and closed again at its foot; a tunnel leads down from the den, under the next sections, into the footer's
             burrow ---------- */}
        {stage > 3 && <Underground sectionRef={readyRef} shown={readyShown} onEnter={enter} />}

        {/* ---------- „Ce exersează copiii” and the news share one backdrop with floating shapes ---------- */}
        {stage > 4 && <div className={`${css.lounge} ${css.loungeNews}`}>
        <Aurora />
        <div className={css.main}>
        {/* ---------- „Ce exersează copiii”: three of the games at a glance, each card a way into its game (no promises
             of future subjects, and no „new” label for games already in the Games section) ---------- */}
        <section ref={comingRef} className={css.section} data-reveal data-shown={comingShown || undefined} aria-labelledby="coming-title">
          <header className={css.sectionHead}>
            <p className={css.eyebrow} style={{ '--_tint': 'var(--sun-100)', '--_ink': 'var(--warning-ink)' } as CSSProperties}>{t('welcome.comingEyebrow')}</p>
            <h2 id="coming-title" className={css.h2}>{t('welcome.comingTitle')}</h2>
            <p className={css.sectionLead}>{t('welcome.comingLead')}</p>
          </header>
          {/* a row that scrolls sideways on phones must take keyboard focus to be scrolled without a pointer (WCAG 2.1.1) */}
          {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
          <ul ref={comingRow} className={css.coming} tabIndex={comingSwipe ? 0 : undefined} aria-labelledby={comingSwipe ? 'coming-title' : undefined}
            data-swipe={comingSwipe || undefined} onScroll={comingSwipe ? followComing : undefined}>
            {COMING.map(([id, Art, tint, g1, g2], i) => {
              const game = games.find((g) => g.id === id);
              return game && (
                <TiltCard key={id} className={css.card} current={comingSwipe && i === comingAt} style={{ '--_i': i, '--_tint': `var(${tint})`, '--_g1': `var(${g1})`, '--_g2': `var(${g2})` } as CSSProperties}>
                  <span className={css.spot} aria-hidden="true" />
                  <Pane name={Art} />
                  <h3 className={`${css.benefitTitle} ${css.cardTitle}`}><Link to={`/jocuri/${id}/`} className={css.cardLink} onClick={markSeen}>{p(game.title)}</Link></h3>
                  <p className={css.comingHint}>{t(`welcome.comingHint${i + 1}` as 'welcome.comingHint1')}</p>
                </TiltCard>
              );
            })}
          </ul>
          {/* where the row is: one dot per card, the current one long; a dot is named after its card and shows it; the
               group's name says what the dots are for */}
          {comingSwipe && (
            <div className={css.dots} role="group" aria-label={t('welcome.comingDots')}>
              {COMING.map(([id], i) => (
                <button key={id} type="button" aria-label={p(games.find((g) => g.id === id)?.title ?? { ro: id, en: id })} aria-current={i === comingAt || undefined}
                  onClick={() => showComing(i)} />
              ))}
            </div>
          )}
        </section>

        {/* ---------- News: same heading style as the section above; the sign-up form, nothing sent or kept (D-098).
             Not in the account build, which has its own adult pages (D-100). ---------- */}
        {import.meta.env.VITE_PLATFORM !== 'on' && (
          <News head={{ section: css.sectionHead, eyebrow: css.eyebrow, h2: css.h2, lead: css.sectionLead }} />
        )}
        </div>
        </div>}

      </main>
      {stage > 5 && <Footer />}
    </div>
  );
}
