import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Hand, Mail, MapPin, Play, ShieldCheck, Smile, Sparkles, Star, WifiOff } from 'lucide-react';
import {
  ActionInput, Alert, Badge, Button, Card, Character, Field, PathNode, cn,
  type CharacterId, type PathNodeState,
} from '@poiana/ui';
import { useSettings } from '@/platform/settings/settingsStore';
import { useLocale } from '@/platform/i18n/useLocale';
import { CONT_PATH, WHO_WORDS } from '@/screens/Family/words';
// the registry only (each game's name, icon and facts), never a game itself: the landing must not load an engine
import { GAMES, GAMES_PATH, gamePath } from '@/games/registry';
import { GameIcon } from '@/games/icons';
import { Logo } from './Logo';
import { Questions } from './Questions';
import { GameScene } from './scenes';

/*
 * The landing below the hero (D-127), loaded in its own chunk: the games as a grid of cards, one per game that exists
 * and places kept for those to come (D-130, D-132), how a game plays, the facts for grown-ups with their questions and the news sign-up, the last call and
 * the footer (no links in it).
 */

/** The path in „Cum se joacă”: a few levels done, the current one, the rest still ahead, a chest at the end. */
const PATH: Array<{ state: PathNodeState; kind?: 'lesson' | 'chest'; crown?: boolean; dx: number }> = [
  { state: 'perfect', crown: true, dx: 0 }, { state: 'completed', dx: 52 }, { state: 'current', dx: 70 },
  { state: 'locked', dx: 40 }, { state: 'locked', dx: -16 }, { state: 'locked', kind: 'chest', dx: -40 },
];

export default function Below({ onOpen, onEnter, still }: { onOpen(): void; onEnter(): void; still: boolean }) {
  return (
    <>
      <Games onOpen={onOpen} still={still} />
      <HowItPlays still={still} />
      <Grownups />
      <Ready onEnter={onEnter} still={still} />
    </>
  );
}

/** The friends in the footer: who, how they stand. */
const CROWD: Array<[CharacterId, 'idle' | 'wave' | 'cheer' | 'think']> = [
  ['oac', 'idle'], ['mimi', 'wave'], ['martinel', 'idle'], ['tup', 'wave'], ['ilinca', 'idle'], ['nori', 'think'], ['sori', 'idle'],
];

/**
 * The footer, outside <main> so it stays the page's contentinfo, and with no links: white, with the whole cast in a row
 * (each one hops when pointed at), the logo, the line about the games and the three short facts.
 */
export function Footer({ still }: { still: boolean }) {
  const { t } = useTranslation(['shell', 'common']);
  const [hops, setHops] = useState<Record<string, number>>({});
  // the third fact counts the registry's games and all their levels, as the hero's does
  const games = t('common:count.game', { count: GAMES.length });
  const levels = t('common:count.level', { count: GAMES.reduce((n, g) => n + g.levelCount, 0) });
  const facts: Array<[ReactNode, string]> = [
    [<ShieldCheck key="a" />, t('welcome.factAds')],
    [<WifiOff key="o" />, t('welcome.benefit3Title')],
    [<Star key="s" />, t('welcome.factGames', { games, levels })],
  ];
  return (
    <footer className="bg-background">
      <div className="mx-auto max-w-6xl px-5 pt-4 pb-12">
        <div aria-hidden className="flex items-end justify-center gap-1 sm:gap-4">
          {CROWD.map(([who, pose], i) => (
            // a pointer's extra inside a picture hidden from assistive tech: a tap makes the friend hop
            // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions
            <div key={who} onClick={() => setHops((h) => ({ ...h, [who]: (h[who] ?? 0) + 1 }))}
              className={cn('w-[13%] max-w-18 cursor-pointer', i % 2 && 'mb-2')}>
              <Character who={who} pose={pose} size={72} motion={!still} react={hops[who] ?? 0}
                className="h-auto w-full transition-transform duration-200 hover:-translate-y-2" />
            </div>
          ))}
        </div>
        <div className="mt-8 flex flex-col items-center gap-4 text-center sm:flex-row sm:justify-between sm:text-left">
          <div className="grid justify-items-center gap-1 sm:justify-items-start">
            <Logo />
            <p className="text-small font-bold text-muted-foreground">{t('welcome.footerMade')}</p>
          </div>
          <ul className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-small font-bold text-muted-foreground">
            {facts.map(([icon, text]) => (
              <li key={text} className="inline-flex items-center gap-1.5 [&_svg]:size-4 [&_svg]:text-brand-600 dark:[&_svg]:text-brand-300">{icon}{text}</li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}

/* ---------- the games: one card per game, its host standing on it ---------- */

function SectionHead({ id, eyebrow, title, lead, align = 'center' }: { id: string; eyebrow: string; title: string; lead?: string; align?: 'center' | 'start' }) {
  return (
    <div className={cn('mb-10 max-w-2xl', align === 'center' ? 'mx-auto text-center' : '')}>
      <p className="text-caption font-extrabold tracking-[0.12em] text-brand-800 uppercase dark:text-brand-300">{eyebrow}</p>
      <h2 id={id} className="mt-2 text-3xl leading-tight text-balance sm:text-4xl">{title}</h2>
      {lead && <p className="mt-3 text-lg text-muted-foreground">{lead}</p>}
    </div>
  );
}

/** A link whose ::after covers its card, so a tap anywhere on the card follows it; the ring is drawn around the card. */
const STRETCHED = 'outline-none after:absolute after:inset-0 after:rounded-2xl after:content-[\'\'] focus-visible:after:outline-3 focus-visible:after:outline-offset-2 focus-visible:after:outline-ring';

/**
 * A game on the landing (D-132): a card in the grid, its host standing on its picture. One card per game of the
 * registry (games/registry.ts, D-143); a new game is an entry there (and its scene in art.tsx), and the grid grows by a card.
 */
interface LandingGame {
  id: string;
  /** Which scene of art.tsx is drawn behind its host. */
  scene: string;
  href: string;
  title: string;
  tagline: string;
  /** Its own small icon, on the picture's corner. */
  icon: ReactNode;
  host: { who: CharacterId; pose: 'idle' | 'wave' | 'point' | 'think' | 'talk' };
  /** The picture's tint, light and dark (full class names, so Tailwind sees them). */
  tint: string;
  /** Ages first (blue), then what it holds (outlined). */
  ages: string[];
  facts: string[];
}

/**
 * The games still to come: one quiet card with a friend waiting on it, so the grid shows there is room for more. It
 * takes whatever is left of the grid's last row (two columns on a tablet, three from a laptop up; the whole of a new
 * row when the games fill theirs), so the grid ends on a full row however many games there are (D-153, D-154). Where
 * it is wider than one column its picture stands beside its words. Full class names, so Tailwind sees them.
 */
const SOON_SPAN = {
  sm: { 1: '', 2: 'sm:max-lg:col-span-2 sm:max-lg:[&>div]:flex-row sm:max-lg:[&>div>div:first-child]:h-auto sm:max-lg:[&>div>div:first-child]:min-h-36 sm:max-lg:[&>div>div:first-child]:w-2/5 sm:max-lg:[&>div>div:last-child]:justify-center' },
  lg: {
    1: '',
    2: 'lg:col-span-2 lg:[&>div]:flex-row lg:[&>div>div:first-child]:h-auto lg:[&>div>div:first-child]:w-2/5 lg:[&>div>div:last-child]:justify-center',
    3: 'lg:col-span-3 lg:[&>div]:flex-row lg:[&>div>div:first-child]:h-auto lg:[&>div>div:first-child]:min-h-36 lg:[&>div>div:first-child]:w-1/3 lg:[&>div>div:last-child]:justify-center',
  },
} as const;

/**
 * On a phone the cards are one under another: with 27 of them the grown-ups' part began twelve screens down. Eight stand
 * there, one of each kind and for every age; „Vezi toate jocurile” under them opens the rest.
 */
const ON_A_PHONE = new Set(['sarpele', 'dealuri', 'perechile', 'livada', 'baia', 'istetii', 'catesunt', 'cuvintel']);

function Games({ onOpen, still }: { onOpen(): void; still: boolean }) {
  const { t } = useTranslation(['shell', 'common']);
  const { locale } = useLocale();
  const games: LandingGame[] = GAMES.map((g) => ({
    id: g.id, scene: g.landing.scene, href: gamePath(g.slug), title: g.title[locale], tagline: g.tagline[locale],
    icon: <GameIcon id={g.id} className="size-11" />, host: g.landing.host, tint: g.landing.tint,
    ages: g.facets.ages.map((a) => t(`common:age.${a}`)),
    // the ages and how many levels: one row of pills at any width (the endless mode is told on the game's own page)
    facts: [t('common:count.level', { count: g.levelCount })],
  }));
  return (
    <section aria-labelledby="games-title" className="bg-veil py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-5">
        <SectionHead id="games-title" eyebrow={t('welcome.gamesEyebrow')} title={t('welcome.gamesTitle')} lead={t('welcome.gamesLead')} />
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {games.map((g) => <li key={g.id} className={cn('flex', !ON_A_PHONE.has(g.id) && 'max-sm:hidden')}><GameCard game={g} still={still} onOpen={onOpen} /></li>)}
          <li className={cn('flex max-sm:hidden', SOON_SPAN.sm[(2 - (games.length % 2)) as 1 | 2], SOON_SPAN.lg[(3 - (games.length % 3)) as 1 | 2 | 3])}>
            <SoonCard who="ilinca" pose="idle" title={t('welcome.soonTitle')} lead={t('welcome.soonLead')} />
          </li>
        </ul>
        <div className="mt-10 flex justify-center">
          <Button asChild variant="secondary" size="lg" trailing={<ArrowRight />}><Link to={GAMES_PATH} onClick={onOpen}>{t('welcome.gamesAll')}</Link></Button>
        </div>
      </div>
    </section>
  );
}

function GameCard({ game: g, still, onOpen }: { game: LandingGame; still: boolean; onOpen(): void }) {
  const [near, setNear] = useState(false);
  return (
    <article className="flex w-full" onPointerEnter={() => setNear(true)} onPointerLeave={() => setNear(false)} onFocus={() => setNear(true)} onBlur={() => setNear(false)}>
      <Card interactive padding="none" className="relative flex w-full flex-col overflow-hidden">
        <div className={cn('relative flex h-44 items-end justify-center overflow-hidden', g.tint)}>
          <span aria-hidden className="absolute top-3 left-3 z-10">{g.icon}</span>
          <GameScene id={g.scene} />
          <span aria-hidden className="absolute -bottom-10 h-20 w-[60%] rounded-[50%] bg-white/50 dark:bg-night-700" />
          <Character who={g.host.who} pose={near ? 'cheer' : g.host.pose} size={150} motion={!still} className="relative -mb-2 h-auto w-[9.375rem]" />
        </div>
        <div className="flex flex-1 flex-col gap-2 p-5">
          <h3 className="text-xl"><Link to={g.href} className={STRETCHED} onClick={onOpen}>{g.title}</Link></h3>
          <p className="text-small text-muted-foreground">{g.tagline}</p>
          <div className="mt-auto flex flex-wrap gap-1.5 pt-2">
            {g.ages.map((c) => <Badge key={c} size="md" variant="info">{c}</Badge>)}
            {g.facts.map((c) => <Badge key={c} size="md" variant="outline">{c}</Badge>)}
          </div>
        </div>
      </Card>
    </article>
  );
}

/** A place kept for a game still being made: the same card, quiet and dashed, a friend waiting on it in grey. Not a link. */
function SoonCard({ who, pose, title, lead }: { who: CharacterId; pose: 'idle' | 'think'; title: string; lead: string }) {
  return (
    <div className="flex w-full flex-col overflow-hidden rounded-2xl border-2 border-dashed border-border-strong">
      <div aria-hidden className="relative flex h-44 items-end justify-center overflow-hidden bg-muted">
        <span className="absolute -bottom-10 h-20 w-[60%] rounded-[50%] bg-card/60" />
        <Character who={who} pose={pose} size={150} motion={false} className="relative -mb-2 h-auto w-[9.375rem] opacity-45 grayscale" />
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <h3 className="flex items-center gap-2 text-xl [&_svg]:size-5 [&_svg]:text-purple-600 dark:[&_svg]:text-purple-300"><Sparkles aria-hidden />{title}</h3>
        <p className="text-small text-muted-foreground">{lead}</p>
      </div>
    </div>
  );
}

/* ---------- how it plays: the path of levels, stars and chests ---------- */

/** One arched stretch from a level's centre to the next: it leaves and arrives upright, so the track swings like a path. */
const arch = (a: { x: number; y: number }, z: { x: number; y: number }) => {
  const h = (z.y - a.y) * 0.55;
  return `M${a.x} ${a.y} C${a.x} ${a.y + h} ${z.x} ${z.y - h} ${z.x} ${z.y}`;
};

/**
 * A picture of a path, not a control (inert keeps its buttons out of the tab order and the reading): the levels on an
 * arched grey track, measured from where the levels really are, so it stays joined at any width.
 */
function PathPicture({ still }: { still: boolean }) {
  const { t } = useTranslation('shell');
  const box = useRef<HTMLDivElement>(null);
  const nodes = useRef<Array<HTMLDivElement | null>>([]);
  const [centres, setCentres] = useState<Array<{ x: number; y: number }>>([]);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => {
      const o = el.getBoundingClientRect();
      setCentres(nodes.current.map((n) => {
        const r = (n?.querySelector('[data-slot=path-node]') ?? n)?.getBoundingClientRect();
        return r ? { x: r.left + r.width / 2 - o.left, y: r.top + r.height / 2 - o.top } : { x: 0, y: 0 };
      }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const stretches = centres.slice(1).map((z, i) => arch(centres[i]!, z));
  return (
    <div ref={box} aria-hidden inert className="relative mx-auto flex w-full max-w-sm flex-col items-center gap-7 rounded-3xl bg-veil px-6 pt-14 pb-10">
      <svg className="pointer-events-none absolute inset-0 size-full overflow-visible" focusable="false">
        {stretches.map((d, i) => <path key={i} d={d} fill="none" strokeWidth="14" strokeLinecap="round" className="stroke-track" />)}
      </svg>
      {PATH.map((n, i) => (
        <div key={i} ref={(el) => { nodes.current[i] = el; }} className={cn('relative', n.state === 'current' && 'mt-8')} // (never past the screen's edge when the text is set much larger)
          style={{ translate: `calc(${Math.sign(n.dx)} * min(${Math.abs(n.dx) / 16}rem, max(0px, 50vw - 5rem))) 0` }}>
          <PathNode state={n.state} kind={n.kind ?? 'lesson'} crown={n.crown} label="" aria-label={undefined} startLabel={t('welcome.tileOpen')} tabIndex={-1} />
          {n.state === 'current' && (
            <Character who="tup" pose="cheer" size={96} motion={!still} className="absolute top-1/2 right-full mr-6 h-auto w-24 -translate-y-1/2" />
          )}
        </div>
      ))}
    </div>
  );
}

function HowItPlays({ still }: { still: boolean }) {
  const { t } = useTranslation('shell');
  const steps: Array<[ReactNode, string, string]> = [
    [<Hand key="1" />, t('welcome.step1Title'), t('welcome.step1')],
    [<MapPin key="2" />, t('welcome.step2Title'), t('welcome.step2')],
    [<Star key="3" />, t('welcome.step3Title'), t('welcome.step3')],
  ];
  return (
    <section aria-labelledby="path-title" className="py-16 sm:py-24">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 md:grid-cols-2">
        <div>
          <SectionHead id="path-title" align="start" eyebrow={t('welcome.pathEyebrow')} title={t('welcome.pathTitle')} lead={t('welcome.pathLead')} />
          <ol className="grid gap-5">
            {steps.map(([icon, title, text], i) => (
              <li key={title} className="flex gap-4 max-[19rem]:flex-col max-[19rem]:gap-2">
                <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-700 [&_svg]:size-6 dark:bg-night-700 dark:text-brand-300">{icon}</span>
                <div>
                  <h3 className="text-lg"><span className="sr-only">{i + 1}. </span>{title}</h3>
                  <p className="text-muted-foreground">{text}</p>
                </div>
              </li>
            ))}
          </ol>
          <Card variant="success" className="mt-8 flex gap-3 p-5 max-[19rem]:flex-col">
            <Smile className="mt-0.5 size-6 shrink-0" aria-hidden />
            <div>
              <h3 className="text-lg text-inherit">{t('welcome.calmTitle')}</h3>
              <p>{t('welcome.calm')}</p>
            </div>
          </Card>
        </div>
        <PathPicture still={still} />
      </div>
    </section>
  );
}

/* ---------- for grown-ups: the facts, then the news ---------- */

function Grownups() {
  const { t } = useTranslation('shell');
  const classroom = useSettings((s) => s.classroomMode);
  // each fact as a card of the games' own make: a band of its colour with its sign on a white tile, then a name and
  // one sentence of about the same length as its neighbours', so the three stand level (D-149)
  const cards: Array<{ icon: ReactNode; title: string; text: string; band: string; sign: string }> = [
    { icon: <Hand />, title: t('welcome.benefit1Title'), text: t('welcome.benefit1'), band: 'bg-blue-100 dark:bg-night-800', sign: 'text-blue-700 dark:text-blue-300' },
    { icon: <ShieldCheck />, title: t('welcome.benefit2Title'), text: t('welcome.benefit2'), band: 'bg-purple-100 dark:bg-night-800', sign: 'text-purple-700 dark:text-purple-300' },
    { icon: <WifiOff />, title: t('welcome.benefit3Title'), text: t('welcome.benefit3'), band: 'bg-green-100 dark:bg-night-800', sign: 'text-green-700 dark:text-green-300' },
  ];
  return (
    <section id="adulti" tabIndex={-1} aria-labelledby="adults-title" className="scroll-mt-4 py-16 outline-none sm:py-24">
      <div className="mx-auto max-w-6xl px-5">
        <SectionHead id="adults-title" eyebrow={t('welcome.adultsEyebrow')} title={t('welcome.adultsTitle')} />
        {/* three across on a laptop (band on top, words centred); below that one card a row, its band at the left, so a
            narrow column never breaks the three sentences onto different numbers of lines */}
        <ul className="grid gap-4 lg:grid-cols-3 lg:gap-5">
          {cards.map((c) => (
            <li key={c.title} className="flex">
              <Card padding="none" className="flex w-full overflow-hidden max-lg:items-stretch lg:flex-col lg:text-center">
                <div aria-hidden className={cn('grid shrink-0 place-items-center max-lg:w-20 sm:max-lg:w-24 max-[19rem]:hidden lg:h-24', c.band)}>
                  <span className={cn('grid size-12 place-items-center rounded-2xl bg-card sm:size-14 [&_svg]:size-6 sm:[&_svg]:size-7', c.sign)}>{c.icon}</span>
                </div>
                <div className="grid min-w-0 content-center gap-1 p-4 sm:px-5 lg:content-start lg:gap-1.5 lg:p-5">
                  <h3 className="text-xl max-sm:text-lg">{c.title}</h3>
                  <p className="text-small text-muted-foreground lg:text-balance">{c.text}</p>
                </div>
              </Card>
            </li>
          ))}
        </ul>
        {/* not in the account build, which has its own adult pages (D-100), nor in classroom mode */}
        {import.meta.env.VITE_PLATFORM !== 'on' && !classroom && <><MoreChildren /><Questions /><News /></>}
      </div>
    </section>
  );
}

/** The way to the children of this device, for a grown-up who looks for it where the page speaks to them. */
function MoreChildren() {
  const { more } = WHO_WORDS[useSettings((s) => s.locale)];
  return (
    <Link to={CONT_PATH} data-more-children="" className="slab-border mt-4 flex items-center gap-4 rounded-2xl bg-card p-4 transition-colors hover:bg-muted sm:gap-5 sm:px-5 lg:mt-5 max-[19rem]:flex-wrap">
      <span aria-hidden className="flex shrink-0 items-end max-[19rem]:hidden">
        <Character who="oac" size={52} motion={false} shadow={false} />
        <Character who="mimi" size={60} motion={false} shadow={false} className="-ml-3 max-sm:hidden" />
        <Character who="ilinca" size={52} motion={false} shadow={false} className="-ml-3" />
      </span>
      <span className="grid min-w-0 flex-1 gap-1 wrap-anywhere">
        <span className="text-lg leading-tight font-extrabold text-heading">{more.title}</span>
        <span className="text-small text-muted-foreground">{more.text}</span>
      </span>
      <span className="flex shrink-0 items-center gap-1.5 text-small font-extrabold text-link max-sm:hidden">{more.go}<ArrowRight aria-hidden className="size-5" /></span>
      <ArrowRight aria-hidden className="size-6 shrink-0 text-link sm:hidden" />
    </Link>
  );
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** The news sign-up: nothing is sent and nothing is kept (product owner, D-098); the thanks says so. */
function News() {
  const { t } = useTranslation('shell');
  const [address, setAddress] = useState('');
  const [invalid, setInvalid] = useState(false);
  const [done, setDone] = useState(false);
  const thanks = useRef<HTMLDivElement>(null);
  useEffect(() => { if (done) thanks.current?.focus(); }, [done]);
  const valid = EMAIL.test(address.trim());
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!valid) { setInvalid(true); return; }
    setAddress('');
    setInvalid(false);
    setDone(true);
  };
  return (
    // on the page itself, not in a card (product owner, D-155): on a phone a card was a second layer of padding round
    // a field that already has its own edge
    <div className="mt-12 grid items-center gap-6 md:grid-cols-[1fr_1.1fr] md:gap-10" aria-labelledby="news-title" role="region">
      <div>
        <p className="text-caption font-extrabold tracking-[0.12em] text-blue-800 uppercase dark:text-blue-300">{t('welcome.newsEyebrow')}</p>
        <h3 id="news-title" className="mt-1 text-2xl">{t('welcome.newsTitle')}</h3>
        <p className="mt-2 text-muted-foreground">{t('welcome.newsLead')}</p>
      </div>
      {done ? (
        <div ref={thanks} tabIndex={-1} className="outline-none"><Alert tone="success">{t('welcome.newsThanks')}</Alert></div>
      ) : (
        <form noValidate onSubmit={submit}>
          {/* the key stays off until the address is whole (as before D-127); the error shows once the field is left */}
          <Field label={t('welcome.newsEmail')} error={invalid ? t('welcome.newsInvalid') : undefined} reserveMessage>
            <ActionInput size="lg" stackBelow="lg" type="email" name="email" autoComplete="email" maxLength={254} required placeholder={t('welcome.newsPlaceholder')}
              leading={<Mail />} value={address}
              onChange={(e) => { setAddress(e.target.value); if (invalid && EMAIL.test(e.target.value.trim())) setInvalid(false); }}
              onBlur={() => setInvalid(address.trim() !== '' && !valid)}
              // (the key is off until the address is whole, so Enter sent nothing and said nothing)
              onKeyDown={(e) => { if (e.key === 'Enter' && !valid) setInvalid(address.trim() !== ''); }}
              actionLabel={t('welcome.newsSubmit')} actionIcon={<ArrowRight />} actionDisabled={!valid} />
          </Field>
        </form>
      )}
    </div>
  );
}

/* ---------- the last call: the cast cheering, one button ---------- */

function Ready({ onEnter, still }: { onEnter(): void; still: boolean }) {
  const { t } = useTranslation('shell');
  return (
    <section aria-labelledby="ready-title" className="px-5 pb-16 sm:pb-24">
      <div className="mx-auto max-w-6xl rounded-3xl bg-brand-50 dark:bg-night-800">
        <div className="flex flex-col items-center gap-4 px-6 pt-10 pb-12 text-center">
          <div aria-hidden className="flex max-w-full items-end [&>*]:min-w-0 [&>*]:shrink">
            <Character who="martinel" pose="wave" size={120} motion={!still} className="h-auto w-30" />
            <Character who="tup" pose="cheer" size={132} motion={!still} className="-mx-3 h-auto w-33" />
            <Character who="ilinca" pose="wave" size={100} motion={!still} className="h-auto w-25" />
          </div>
          <h2 id="ready-title" className="text-3xl sm:text-4xl">{t('welcome.readyTitle')}</h2>
          <p className="max-w-md text-lg text-muted-foreground">{t('welcome.readyLead')}</p>
          <Button size="lg" leading={<Play />} className="mt-2 sm:min-w-64" onClick={onEnter}>{t('welcome.readyButton')}</Button>
        </div>
      </div>
    </section>
  );
}
