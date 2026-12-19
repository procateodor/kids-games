import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Hand, Mail, MapPin, Play, ShieldCheck, Smile, Sticker, WifiOff } from 'lucide-react';
import {
  ActionInput, Alert, Badge, Button, Card, Character, Field, PathNode, Tabs, TabsContent, TabsList, TabsTrigger, cn,
  type CharacterId, type PathNodeState,
} from '@poiana/ui';
import { useSettings } from '@/platform/settings/settingsStore';
import { useLocale } from '@/platform/i18n/useLocale';
import { LANDING_GAMES, LEVEL_COUNT, levelsOf, type AgeBand } from './games';
import { hostOf } from './hosts';
import { Logo } from './Logo';
import { GameScene } from './art';

/*
 * The landing below the hero (D-127), loaded in its own chunk: the games, how a game plays, the games by age, the facts
 * for grown-ups with the news sign-up, the last call and the footer (no links in it).
 */

const ordered = LANDING_GAMES;
const AGES: AgeBand[] = ['3-6', '7-10'];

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
      <ByAge onOpen={onOpen} />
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
  const facts: Array<[ReactNode, string]> = [
    [<ShieldCheck key="a" />, t('welcome.factAds')],
    [<WifiOff key="o" />, t('welcome.benefit3Title')],
    [<Sticker key="s" />, t('welcome.factCount', { games: t('common:count.game', { count: LANDING_GAMES.length }), levels: t('common:count.level', { count: LEVEL_COUNT }) })],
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

function Games({ onOpen, still }: { onOpen(): void; still: boolean }) {
  const { t } = useTranslation(['shell', 'common']);
  const { p } = useLocale();
  return (
    <section aria-labelledby="games-title" className="bg-veil py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-5">
        <SectionHead id="games-title" eyebrow={t('welcome.gamesEyebrow')} title={t('welcome.gamesTitle')} lead={t('welcome.gamesLead')} />
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {ordered.map((g) => {
            const ages = Object.keys(g.byAge) as AgeBand[];
            const count = levelsOf(g);
            return (
              <li key={g.id} className="flex">
                <GameCard id={g.id} title={p(g.title)} tagline={p(g.tagline)} still={still} onOpen={onOpen}
                  chips={[...ages.map((a) => t(`common:age.${a}`)), t('common:count.level', { count })]} />
              </li>
            );
          })}
        </ul>
        <Card className="mt-8 flex flex-col items-center gap-6 p-6 sm:flex-row sm:p-8">
          <StickerFan />
          <div className="flex-1 text-center sm:text-left">
            <h3 className="text-2xl">{t('welcome.albumTitle')}</h3>
            <p className="mt-1 text-muted-foreground">{t('welcome.albumTagline')} {t('welcome.paradeTitle', { levels: t('common:count.level', { count: LEVEL_COUNT }) })}.</p>
          </div>
          <Button asChild variant="gold" leading={<Sticker />}><Link to="/jocuri/" onClick={onOpen}>{t('welcome.albumOpen')}</Link></Button>
        </Card>
        <div className="mt-10 flex justify-center">
          <Button asChild variant="secondary" size="lg" trailing={<ArrowRight />}><Link to="/jocuri/" onClick={onOpen}>{t('welcome.gamesAll')}</Link></Button>
        </div>
      </div>
    </section>
  );
}

function GameCard({ id, title, tagline, chips, still, onOpen }: { id: string; title: string; tagline: string; chips: string[]; still: boolean; onOpen(): void }) {
  const host = hostOf(id);
  const [near, setNear] = useState(false);
  const Icon = host.icon;
  return (
    <article className="flex w-full" onPointerEnter={() => setNear(true)} onPointerLeave={() => setNear(false)} onFocus={() => setNear(true)} onBlur={() => setNear(false)}>
      <Card interactive padding="none" className="relative flex w-full flex-col overflow-hidden">
        <div className={cn('relative flex h-44 items-end justify-center overflow-hidden', host.tint)}>
          <span aria-hidden className={cn('absolute top-3 left-3 z-10 grid size-9 place-items-center rounded-full [&_svg]:size-5', host.chip)}><Icon /></span>
          <GameScene id={id} />
          <span aria-hidden className="absolute -bottom-10 h-20 w-[60%] rounded-[50%] bg-white/50 dark:bg-night-700" />
          <Character who={host.who} pose={near ? 'cheer' : host.pose} size={150} motion={!still} className="relative -mb-2" />
        </div>
        <div className="flex flex-1 flex-col gap-2 p-5">
          <h3 className="text-xl"><Link to="/jocuri/" className={STRETCHED} onClick={onOpen}>{title}</Link></h3>
          <p className="text-small text-muted-foreground">{tagline}</p>
          <div className="mt-auto flex flex-wrap gap-1.5 pt-2">
            {chips.map((c, i) => <Badge key={c} size="md" variant={i === chips.length - 1 ? 'outline' : 'info'}>{c}</Badge>)}
          </div>
        </div>
      </Card>
    </article>
  );
}

/** Four friends from the glade as die-cut stickers, fanned out. */
function StickerFan() {
  const fan: Array<[CharacterId, string]> = [['oac', '-rotate-12'], ['mimi', '-rotate-3 -ml-5'], ['nori', 'rotate-6 -ml-5'], ['sori', 'rotate-12 -ml-5']];
  return (
    <div aria-hidden className="flex shrink-0">
      {fan.map(([who, turn]) => (
        <span key={who} className={cn('grid size-20 place-items-center rounded-full border-4 border-white bg-gold-200 shadow-[0_4px_0_var(--card-edge)] dark:border-night-600 dark:bg-night-700', turn)}>
          <Character who={who} size={64} motion={false} shadow={false} />
        </span>
      ))}
    </div>
  );
}

/* ---------- how it plays: the path of levels, stickers, no rush ---------- */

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
        <div key={i} ref={(el) => { nodes.current[i] = el; }} className={cn('relative', n.state === 'current' && 'mt-8')} style={{ translate: `${n.dx}px 0` }}>
          <PathNode state={n.state} kind={n.kind ?? 'lesson'} crown={n.crown} label="" aria-label={undefined} startLabel={t('welcome.tileOpen')} tabIndex={-1} />
          {n.state === 'current' && (
            <Character who="tup" pose="cheer" size={96} motion={!still} className="absolute top-1/2 right-full mr-6 -translate-y-1/2" />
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
    [<Sticker key="3" />, t('welcome.step3Title'), t('welcome.step3')],
  ];
  return (
    <section aria-labelledby="path-title" className="py-16 sm:py-24">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 md:grid-cols-2">
        <div>
          <SectionHead id="path-title" align="start" eyebrow={t('welcome.pathEyebrow')} title={t('welcome.pathTitle')} lead={t('welcome.pathLead')} />
          <ol className="grid gap-5">
            {steps.map(([icon, title, text], i) => (
              <li key={title} className="flex gap-4">
                <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-700 [&_svg]:size-6 dark:bg-night-700 dark:text-brand-300">{icon}</span>
                <div>
                  <h3 className="text-lg"><span className="sr-only">{i + 1}. </span>{title}</h3>
                  <p className="text-muted-foreground">{text}</p>
                </div>
              </li>
            ))}
          </ol>
          <Card variant="success" className="mt-8 flex gap-3 p-5">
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

/* ---------- by age: the games for 3–6 and for 7–10, what each practises ---------- */

function ByAge({ onOpen }: { onOpen(): void }) {
  const { t } = useTranslation(['shell', 'common']);
  const { p } = useLocale();
  return (
    <section aria-labelledby="ages-title" className="bg-veil py-16 sm:py-20">
      <div className="mx-auto max-w-4xl px-5">
        <SectionHead id="ages-title" eyebrow={t('welcome.agesEyebrow')} title={t('welcome.comingEyebrow')} lead={t('welcome.agesLead')} />
        <Tabs defaultValue="3-6" className="justify-items-center">
          <TabsList aria-label={t('welcome.agesLabel')}>
            {AGES.map((a) => <TabsTrigger key={a} value={a}>{t(`common:age.${a}`)}</TabsTrigger>)}
          </TabsList>
          {AGES.map((age) => (
            <TabsContent key={age} value={age} className="w-full">
              <ul className="grid gap-3 sm:grid-cols-2">
                {ordered.map((g) => {
                  const band = g.byAge[age];
                  if (!band?.levels) return null;
                  const subjects = band.subjects.map((s) => t(`common:subject.${s}` as 'common:subject.numeratie'));
                  const host = hostOf(g.id);
                  return (
                    <li key={g.id} className="flex">
                      <Card interactive padding="sm" className="relative flex w-full items-center gap-4">
                        <span aria-hidden className={cn('grid size-16 shrink-0 place-items-end justify-center overflow-hidden rounded-2xl', host.tint)}>
                          <Character who={host.who} size={60} motion={false} shadow={false} className="-mb-1" />
                        </span>
                        <div className="min-w-0">
                          <h3 className="text-lg"><Link to="/jocuri/" className={STRETCHED} onClick={onOpen}>{p(g.title)}</Link></h3>
                          <p className="text-small text-muted-foreground">{subjects.join(' · ')}</p>
                          <p className="text-caption font-bold text-subtle">{t('welcome.agesLevels', { levels: t('common:count.level', { count: band.levels }) })}</p>
                        </div>
                      </Card>
                    </li>
                  );
                })}
              </ul>
            </TabsContent>
          ))}
        </Tabs>
      </div>
    </section>
  );
}

/* ---------- for grown-ups: the facts, then the news ---------- */

function Grownups() {
  const { t } = useTranslation('shell');
  const classroom = useSettings((s) => s.classroomMode);
  const cards: Array<[ReactNode, string, string, string]> = [
    [<Hand key="t" />, t('welcome.benefit1Title'), t('welcome.benefit1'), 'bg-blue-100 text-blue-700 dark:bg-night-700 dark:text-blue-300'],
    [<ShieldCheck key="s" />, t('welcome.benefit2Title'), t('welcome.benefit2'), 'bg-purple-100 text-purple-700 dark:bg-night-700 dark:text-purple-300'],
    [<WifiOff key="o" />, t('welcome.benefit3Title'), t('welcome.benefit3'), 'bg-green-100 text-green-700 dark:bg-night-700 dark:text-green-300'],
  ];
  return (
    <section id="adulti" tabIndex={-1} aria-labelledby="adults-title" className="scroll-mt-4 py-16 outline-none sm:py-24">
      <div className="mx-auto max-w-6xl px-5">
        <SectionHead id="adults-title" eyebrow={t('welcome.adultsEyebrow')} title={t('welcome.adultsTitle')} />
        <ul className="grid gap-5 md:grid-cols-3">
          {cards.map(([icon, title, text, paint]) => (
            <li key={title} className="flex">
              <Card padding="lg" className="w-full">
                <span aria-hidden className={cn('mb-4 grid size-12 place-items-center rounded-2xl [&_svg]:size-6', paint)}>{icon}</span>
                <h3 className="text-xl">{title}</h3>
                <p className="mt-2 text-muted-foreground">{text}</p>
              </Card>
            </li>
          ))}
        </ul>
        {/* not in the account build, which has its own adult pages (D-100), nor in classroom mode */}
        {import.meta.env.VITE_PLATFORM !== 'on' && !classroom && <News />}
      </div>
    </section>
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
    <Card padding="lg" className="mt-10 grid items-center gap-6 md:grid-cols-[1fr_1.1fr] md:p-8" aria-labelledby="news-title" role="region">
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
            <ActionInput size="lg" type="email" name="email" autoComplete="email" maxLength={254} required placeholder={t('welcome.newsPlaceholder')}
              leading={<Mail />} value={address}
              onChange={(e) => { setAddress(e.target.value); if (invalid && EMAIL.test(e.target.value.trim())) setInvalid(false); }}
              onBlur={() => setInvalid(address.trim() !== '' && !valid)}
              actionLabel={t('welcome.newsSubmit')} actionIcon={<ArrowRight />} actionDisabled={!valid} />
          </Field>
        </form>
      )}
    </Card>
  );
}

/* ---------- the last call: the cast cheering, one button ---------- */

function Ready({ onEnter, still }: { onEnter(): void; still: boolean }) {
  const { t } = useTranslation('shell');
  return (
    <section aria-labelledby="ready-title" className="px-5 pb-16 sm:pb-24">
      <div className="mx-auto max-w-6xl rounded-3xl bg-brand-50 dark:bg-night-800">
        <div className="flex flex-col items-center gap-4 px-6 pt-10 pb-12 text-center">
          <div aria-hidden className="flex items-end">
            <Character who="martinel" pose="wave" size={120} motion={!still} />
            <Character who="tup" pose="cheer" size={132} motion={!still} className="-mx-3" />
            <Character who="ilinca" pose="wave" size={100} motion={!still} />
          </div>
          <h2 id="ready-title" className="text-3xl sm:text-4xl">{t('welcome.readyTitle')}</h2>
          <p className="max-w-md text-lg text-muted-foreground">{t('welcome.readyLead')}</p>
          <Button size="lg" leading={<Play />} className="mt-2 sm:min-w-64" onClick={onEnter}>{t('welcome.readyButton')}</Button>
        </div>
      </div>
    </section>
  );
}
