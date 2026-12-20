import { useState, type CSSProperties, type MouseEvent } from 'react';
import { Award, BookOpen, Footprints, Minus, Plus, RotateCcw, Sparkles, Volume2, Zap } from 'lucide-react';
import { Button, Slider } from '@poiana/ui';
import {
  AchievementTile, AnswerLine, AppleIcon, BadgeArt, BoltIcon, ClockIcon, ComboIcon, FinishIcon, RulerIcon, SparkleIcon, TargetIcon, TrophyIcon, ChestArt, CheckBar, Confetti, DailyQuestCard, FeedbackSheet, FlameIcon, GemIcon, HeartIcon,
  LeagueEmblem, LeagueLadder, LeagueTable, LearningPath, LessonHeader, LessonPopover, LevelCompleteCard, LevelTrailMini, PathNode, PictureChoice, PictureChoiceGrid, ProgressBar, ProgressRing,
  RewardChest, RewardDialog, RO_DAYS, StarIcon, StatPill, StepTracker, StickerTile, StreakWeek, UnitBanner, WordBank, WordBuilder, WordTile, XpBurst,
  type BankWord, type LevelPop, type LeagueRow, type LeagueTier, type ChestState, type PathItem, type PathNodeKind, type PathNodeState, type PictureChoiceOption, type StatKind, type StreakDayState,
  type Tone, type TrackerStep,
} from '@ui/components/learning';
import { Cell, Demo, Section } from '../kit';
import type { RunbookSection } from './index';

/* ---------- little pictures, drawn here (no remote assets) ---------- */

function Apple() {
  return (
    <svg viewBox="0 0 64 64">
      <path className="fill-red-500" d="M32 19c-7-5-21-3-22 11-1 12 7 26 14 26 4 0 5-2 8-2s4 2 8 2c7 0 15-14 14-26-1-14-15-16-22-11z" />
      <path className="fill-green-500" d="M33 18c0-7 5-11 12-11 0 7-5 11-12 11z" />
      <path className="fill-none stroke-gold-800" strokeWidth="3" strokeLinecap="round" d="M32 20c0-4-1-7-3-10" />
      <ellipse className="fill-white/50" cx="20" cy="31" rx="3.5" ry="7" transform="rotate(18 20 31)" />
    </svg>
  );
}
function Fish() {
  return (
    <svg viewBox="0 0 64 64">
      <path className="fill-blue-600" d="M44 32 59 19v26z" />
      <ellipse className="fill-blue-500" cx="28" cy="32" rx="20" ry="13" />
      <path className="fill-blue-300" d="M22 20c4-7 11-8 16-4l-7 6z" />
      <path className="fill-none stroke-blue-300" strokeWidth="2.5" strokeLinecap="round" d="M32 26c3 4 3 8 0 12" />
      <circle className="fill-white" cx="17" cy="29" r="4" />
      <circle className="fill-night-950" cx="17" cy="29" r="2" />
    </svg>
  );
}
function Sun() {
  return (
    <svg viewBox="0 0 64 64">
      <g className="stroke-gold-500" strokeWidth="5" strokeLinecap="round">
        {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <path key={a} d="M32 6v7" transform={`rotate(${a} 32 32)`} />)}
      </g>
      <circle className="fill-gold-500" cx="32" cy="32" r="15" />
      <circle className="fill-yellow-300" cx="27" cy="27" r="5" />
    </svg>
  );
}
function Leaf() {
  return (
    <svg viewBox="0 0 64 64">
      <path className="fill-green-500" d="M11 53C9 30 24 12 53 10c2 27-14 43-42 43z" />
      <path className="fill-none stroke-green-700" strokeWidth="3" strokeLinecap="round" d="M13 51 41 23" />
    </svg>
  );
}
function Flower() {
  return (
    <svg viewBox="0 0 64 64">
      <path className="fill-none stroke-green-600" strokeWidth="4" strokeLinecap="round" d="M32 36v22" />
      {[0, 72, 144, 216, 288].map((a) => <circle key={a} className="fill-pink-500" cx="32" cy="15" r="9" transform={`rotate(${a} 32 27)`} />)}
      <circle className="fill-gold-500" cx="32" cy="27" r="7" />
    </svg>
  );
}

const TONES: Tone[] = ['brand', 'green', 'blue', 'gold', 'purple', 'streak'];

/* ---------- Progress ---------- */

function ProgressBars() {
  const [v, setV] = useState(3);
  return (
    <Section id="learning-progress-bars" title="Progress bars"
      description="A rounded track with a glossy fill that springs to its value. Solid or in segments, five tones, three sizes; a label and a value above, or the value inside. When it fills, it turns gold with a flash and a shine.">
      <Demo label="Tones" className="grid max-w-xl gap-4">
        {TONES.map((t, i) => <ProgressBar key={t} tone={t} value={35 + i * 12} aria-label={`${t} progress`} label={<span className="capitalize">{t}</span>} />)}
      </Demo>
      <Demo label="Sizes" className="grid max-w-xl gap-4">
        <ProgressBar size="sm" value={40} label="sm" />
        <ProgressBar size="md" value={55} label="md" />
        <ProgressBar size="lg" value={70} label="lg" />
      </Demo>
      <Demo label="Label, value, value inside" className="grid max-w-xl gap-5">
        <ProgressBar value={6} max={10} tone="blue" label="Cuvinte învățate" valueLabel />
        <ProgressBar value={20} max={30} tone="gold" size="lg" valueLabel="20 / 30" valueInside aria-label="Câștigă 30 XP" />
      </Demo>
      <Demo label="Segmented" note="One segment per step; a fraction fills part of one." className="grid max-w-xl gap-5">
        <ProgressBar segments={5} value={3} tone="green" label="Misiuni" valueLabel />
        <ProgressBar segments={8} value={5.5} tone="purple" size="lg" aria-label="Întrebări" />
        <ProgressBar segments={3} value={3} size="sm" aria-label="Gata" />
      </Demo>
      <Demo label="States" className="grid max-w-xl gap-5">
        <ProgressBar value={0} label="Empty" valueLabel />
        <ProgressBar value={45} label="In progress" valueLabel />
        <ProgressBar value={100} label="Complete (gold)" valueLabel />
      </Demo>
      <Demo label="Try it" note="Fill it to see the gold flash; the spring calms down under reduced motion." className="grid max-w-xl gap-4" stage="muted">
        <ProgressBar segments={5} value={v} tone="green" size="lg" label="Lecția de azi" valueLabel />
        <ProgressBar value={v * 20} tone="blue" aria-label="Lecția de azi" />
        <div className="flex gap-3">
          <Button variant="neutral" size="icon" aria-label="Mai puțin" onClick={() => setV((x) => Math.max(0, x - 1))}><Minus aria-hidden /></Button>
          <Button variant="neutral" size="icon" aria-label="Mai mult" onClick={() => setV((x) => Math.min(5, x + 1))}><Plus aria-hidden /></Button>
          <Button variant="gold" onClick={() => setV(5)}>Umple</Button>
        </div>
      </Demo>
    </Section>
  );
}

const STEPS: TrackerStep[] = [
  { label: 'Ascultă', state: 'done' },
  { label: 'Repetă', state: 'done' },
  { label: 'Alege', state: 'current' },
  { label: 'Scrie', state: 'upcoming' },
  { label: 'Bonus', state: 'locked' },
];
const STEP_FLOW = ['Profil', 'Avatar', 'Joc', 'Gata'];

function RingsSteps() {
  const [step, setStep] = useState(1);
  return (
    <Section id="learning-rings-steps" title="Rings, steps and trails"
      description="A progress ring with a number or an icon inside; a stepper for multi-step flows (done, current, upcoming, locked); and a compact trail of level stones ending in a chest.">
      <Demo label="ProgressRing: sizes">
        <Cell label="sm"><ProgressRing size="sm" value={40}>2</ProgressRing></Cell>
        <Cell label="md"><ProgressRing size="md" value={60} tone="blue"><BookOpen aria-hidden className="text-blue-500" /></ProgressRing></Cell>
        <Cell label="lg"><ProgressRing size="lg" value={75} tone="purple">3/4</ProgressRing></Cell>
        <Cell label="xl"><ProgressRing size="xl" value={30} tone="streak"><FlameIcon /></ProgressRing></Cell>
      </Demo>
      <Demo label="ProgressRing: tones and states">
        {TONES.map((t) => <Cell key={t} label={t}><ProgressRing value={55} tone={t} aria-label={t}>55</ProgressRing></Cell>)}
        <Cell label="empty"><ProgressRing value={0} aria-label="empty">0</ProgressRing></Cell>
        <Cell label="complete (gold)"><ProgressRing value={100} aria-label="complete"><StarIcon /></ProgressRing></Cell>
      </Demo>
      <Demo label="StepTracker: every state" className="block" stage="grid">
        <StepTracker steps={STEPS} />
      </Demo>
      <Demo label="StepTracker: try it" className="grid gap-4" stage="muted">
        <StepTracker steps={STEP_FLOW.map((label, i) => ({ label, state: i < step ? 'done' : i === step ? 'current' : 'upcoming' }))} />
        <div className="flex gap-3">
          <Button variant="neutral" disabled={step === 0} onClick={() => setStep((s) => Math.max(0, s - 1))}>Înapoi</Button>
          <Button disabled={step === STEP_FLOW.length} onClick={() => setStep((s) => Math.min(STEP_FLOW.length, s + 1))}>Mai departe</Button>
        </div>
      </Demo>
      <Demo label="LevelTrailMini" note="done (stars), current (ring), upcoming; the chest locked, ready, open." className="grid gap-6">
        <LevelTrailMini levels={[{ state: 'done', stars: 3 }, { state: 'done', stars: 2 }, { state: 'current' }, { state: 'upcoming' }, { state: 'upcoming' }]} chest="locked" />
        <LevelTrailMini tone="blue" levels={[{ state: 'done', stars: 3 }, { state: 'done', stars: 1 }, { state: 'done', stars: 2 }, { state: 'done', stars: 3 }]} chest="ready" />
        <LevelTrailMini tone="purple" levels={[{ state: 'done', stars: 3 }, { state: 'done', stars: 3 }, { state: 'done', stars: 3 }]} chest="open" />
      </Demo>
    </Section>
  );
}

/* ---------- Icons ---------- */

const ICON_SET = [
  ['flame', FlameIcon], ['gem', GemIcon], ['heart', HeartIcon], ['bolt', BoltIcon], ['star', StarIcon], ['trophy', TrophyIcon],
  ['apple', AppleIcon], ['sparkle', SparkleIcon], ['target', TargetIcon], ['clock', ClockIcon], ['combo', ComboIcon], ['ruler', RulerIcon], ['finish', FinishIcon],
] as const;
/** The defaults (the Refined look; the border as the counters and coloured bands wear it) and a few presets to compare. */
const KNOBS = { border: 4.2, lip: 1, gloss: 1 };
const PRESETS: Array<{ name: string; border: number; lip: number; gloss: number }> = [
  { name: 'Refined (default)', ...KNOBS },
  { name: 'No border (most places)', border: 0, lip: 1, gloss: 1 },
  { name: 'Soft accents', border: 4.2, lip: 1, gloss: 0.5 },
  { name: 'Sticker', border: 6, lip: 1.4, gloss: 1 },
  { name: 'Toy', border: 4.6, lip: 2.2, gloss: 1 },
  { name: 'Pure flat', border: 4.6, lip: 0, gloss: 0 },
];
const POPS: LevelPop[] = ['bounce', 'spin', 'soft'];

function IconRow({ size }: { size: number }) {
  return (
    <div className="flex flex-wrap items-end gap-5">
      {ICON_SET.map(([name, Icon]) => (
        <span key={name} title={name} style={{ width: size, height: size }} className="grid place-items-center [&>svg]:size-full">
          <Icon />
        </span>
      ))}
    </div>
  );
}

function Icons() {
  const [knobs, setKnobs] = useState(KNOBS);
  const [done, setDone] = useState(false);
  const vars = { '--sticker-border': knobs.border, '--sticker-lip': knobs.lip, '--sticker-gloss': knobs.gloss } as CSSProperties;
  const set = (k: keyof typeof KNOBS) => (v: number[]) => setKnobs((o) => ({ ...o, [k]: v[0] ?? o[k] }));
  return (
    <Section id="learning-icons" title="Icon set"
      description="Every small icon is one sticker on a 24 × 24 grid, in the cast's three flat tones: a darker lip below, a face with rounded corners, and one or two lighter accents in the icon's own colour. No white gloss, no gradients, no outlines; a white border only where it sits on a key or a coloured band (`STICKER_BORDER`). Tune the three knobs live (they are CSS variables with the defaults shown first), compare on white, on the night page and on a coloured band, then keep the values you like.">
      <Demo label="Tune" stage="muted" className="grid gap-5 lg:grid-cols-3">
        <label className="grid gap-2 text-small font-bold">White border (counters, coloured bands) · {knobs.border.toFixed(1)}
          <Slider value={[knobs.border]} onValueChange={set('border')} min={0} max={7} step={0.1} thumbLabels={['White border']} formatValue={(v) => v.toFixed(1)} />
        </label>
        <label className="grid gap-2 text-small font-bold">Lip depth · {knobs.lip.toFixed(1)}
          <Slider value={[knobs.lip]} onValueChange={set('lip')} min={0} max={3} step={0.1} thumbLabels={['Lip depth']} formatValue={(v) => v.toFixed(1)} />
        </label>
        <label className="grid gap-2 text-small font-bold">Light accents · {Math.round(knobs.gloss * 100)}%
          <Slider value={[knobs.gloss]} onValueChange={set('gloss')} min={0} max={1} step={0.05} thumbLabels={['Light accents']} formatValue={(v) => `${Math.round(v * 100)}%`} />
        </label>
        <div className="flex flex-wrap gap-2 lg:col-span-3">
          {PRESETS.map((p) => (
            <Button key={p.name} size="sm" variant={p.border === knobs.border && p.lip === knobs.lip && p.gloss === knobs.gloss ? 'primary' : 'neutral'}
              onClick={() => setKnobs({ border: p.border, lip: p.lip, gloss: p.gloss })}>{p.name}</Button>
          ))}
        </div>
      </Demo>
      <div style={vars} className="grid gap-4">
        <Demo label="On white" note="96 · 48 · 24 px" className="grid gap-6 bg-white">
          <IconRow size={96} /><IconRow size={48} /><IconRow size={24} />
        </Demo>
        <Demo label="On the night page" className="grid gap-6 bg-night-950">
          <IconRow size={96} /><IconRow size={48} /><IconRow size={24} />
        </Demo>
        <Demo label="On a coloured band" className="grid gap-6 bg-orange-500">
          <IconRow size={48} />
        </Demo>
      </div>
      <Demo label="Level done: how the sign pops" note="bounce (default) · spin · soft" className="items-end gap-10">
        {POPS.map((p) => (
          <Cell key={p} label={p}><PathNode state={done ? 'completed' : 'available'} pop={p} label={`pop ${p}`} /></Cell>
        ))}
        <Button size="sm" variant={done ? 'neutral' : 'primary'} leading={done ? <RotateCcw aria-hidden /> : undefined} onClick={() => setDone((d) => !d)}>
          {done ? 'Reset' : 'Finish the levels'}
        </Button>
      </Demo>
    </Section>
  );
}

/* ---------- Rewards ---------- */

const KINDS: StatKind[] = ['streak', 'gems', 'hearts', 'xp', 'stars'];
const week = (states: StreakDayState[]) => RO_DAYS.map((d, i) => ({ ...d, state: states[i] ?? 'future' }));

function Stats() {
  const [vals, setVals] = useState<Record<StatKind, number>>({ streak: 3, gems: 120, hearts: 5, xp: 340, stars: 12 });
  const bump = (k: StatKind, n: number) => setVals((v) => ({ ...v, [k]: v[k] + n }));
  return (
    <Section id="learning-stats" title="Stats and streaks"
      description="Stats are a two-tone icon and a number that counts up, with a “+N” that pops when it rises. Hearts are shields (a bonus), never lives. The week shows days played; a day without play is a calm grey dot, never a cross, and nothing is ever lost.">
      <Demo label="StatPill: kinds (plain, for top bars)">
        {KINDS.map((k) => <Cell key={k} label={k}><StatPill kind={k} value={vals[k]} /></Cell>)}
      </Demo>
      <Demo label="Sizes and the pill variant">
        <Cell label="sm"><StatPill kind="streak" value={3} size="sm" /></Cell>
        <Cell label="md"><StatPill kind="streak" value={3} /></Cell>
        <Cell label="lg"><StatPill kind="streak" value={3} size="lg" /></Cell>
        <Cell label="pill sm"><StatPill kind="gems" value={120} size="sm" variant="pill" /></Cell>
        <Cell label="pill md"><StatPill kind="xp" value={340} variant="pill" /></Cell>
        <Cell label="inactive (not yet today)"><StatPill kind="streak" value={0} inactive /></Cell>
      </Demo>
      <Demo label="Try it: count-up and +N" stage="muted" className="grid gap-4">
        <div className="flex flex-wrap items-center gap-6 pt-4">
          {KINDS.map((k) => <StatPill key={k} kind={k} value={vals[k]} variant="pill" />)}
        </div>
        <div className="flex flex-wrap gap-3">
          <Button size="sm" variant="streak" onClick={() => bump('streak', 1)}>+1 zi</Button>
          <Button size="sm" variant="secondary" onClick={() => bump('gems', 15)}>+15</Button>
          <Button size="sm" variant="danger" onClick={() => bump('hearts', 1)}>+1 scut</Button>
          <Button size="sm" variant="gold" onClick={() => bump('xp', 10)}>+10 XP</Button>
          <Button size="sm" variant="gold" onClick={() => bump('stars', 3)}>+3 stele</Button>
        </div>
      </Demo>
      <Demo label="StreakWeek" note="played · today (inviting) · today played · a pause (neutral) · future" className="grid gap-4 lg:grid-cols-3">
        <StreakWeek days={week(['played', 'played', 'played', 'today'])} message="3 zile la rând!" hint="Joacă azi și flacăra crește." />
        <StreakWeek days={week(['played', 'not-played', 'played', 'played', 'today-played'])} message="3 zile la rând!" hint="Ai jucat azi. Bravo!" />
        <StreakWeek days={week(['today'])} message="Hai să începem!" hint="Prima zi a săptămânii." />
      </Demo>
    </Section>
  );
}

function QuestsChests() {
  const [xp, setXp] = useState(20);
  const [claimed, setClaimed] = useState(false);
  const [chest, setChest] = useState<ChestState>('ready');
  const [won, setWon] = useState(false);
  return (
    <Section id="learning-quests-chests" title="Quests and chests"
      description="A daily quest fills a gold bar toward a chest; full, the chest wiggles and a gold key claims it; claimed shows a check. The chest itself: closed, ready (a slow halo, tappable), opening (the lid bounces in a burst of sparkles), open with the reward. A claimed chest opens in a RewardDialog: the lid flies, a little confetti, the rewards pop out, one CONTINUE key.">
      <Demo label="DailyQuestCard: states" className="grid gap-4 lg:grid-cols-3">
        <DailyQuestCard icon={<BoltIcon />} title="Câștigă 30 XP" value={20} max={30} />
        <DailyQuestCard icon={<TargetIcon />} title="Termină 2 lecții" value={2} max={2} onClaim={() => undefined} />
        <DailyQuestCard icon={<FlameIcon />} title="Joacă o zi" value={1} max={1} status="claimed" />
      </Demo>
      <Demo label="Try it" stage="muted" className="grid max-w-md gap-3">
        <DailyQuestCard icon={<BoltIcon />} title="Câștigă 30 XP" value={xp} max={30} status={claimed ? 'claimed' : undefined} onClaim={() => setClaimed(true)} />
        <div className="flex gap-3">
          <Button variant="gold" size="sm" disabled={xp >= 30} onClick={() => setXp((x) => Math.min(30, x + 5))}>+5 XP</Button>
          <Button variant="neutral" size="sm" leading={<RotateCcw aria-hidden />} onClick={() => { setXp(20); setClaimed(false); }}>Din nou</Button>
        </div>
      </Demo>
      <Demo label="RewardChest: states" stage="grid" className="items-end gap-8">
        <Cell label="closed"><RewardChest state="closed" /></Cell>
        <Cell label="ready"><RewardChest state="ready" /></Cell>
        <Cell label="opening"><RewardChest state="opening" /></Cell>
        <Cell label="open"><RewardChest state="open" reward={<><GemIcon /> +20</>} /></Cell>
        <Cell label="sm / lg"><span className="flex items-end gap-4"><RewardChest size="sm" state="ready" /><RewardChest size="lg" state="closed" /></span></Cell>
      </Demo>
      <Demo label="Try it: tap the chest" stage="muted" className="items-end gap-6">
        <RewardChest size="lg" state={chest} reward={<><GemIcon /> +20</>} onOpen={() => setChest('opening')} onOpenComplete={() => setChest('open')} />
        <Button variant="neutral" size="sm" leading={<RotateCcw aria-hidden />} onClick={() => setChest('ready')}>Din nou</Button>
      </Demo>
      <Demo label="RewardDialog: what a claimed chest held" stage="muted">
        <Button variant="gold" onClick={() => setWon(true)}>Ia cufărul</Button>
        <RewardDialog open={won} onOpenChange={setWon} title="Cufărul s-a deschis!" description="Ai primit 20 de pietre prețioase și 10 XP."
          rewards={[{ icon: <GemIcon />, amount: '+20', label: 'pietre prețioase' }, { icon: <BoltIcon />, amount: '+10', label: 'XP' }]} />
      </Demo>
    </Section>
  );
}

function Sticker({ which }: { which: 'apple' | 'fish' | 'sun' | 'leaf' | 'flower' }) {
  return { apple: <Apple />, fish: <Fish />, sun: <Sun />, leaf: <Leaf />, flower: <Flower /> }[which];
}

function Achievements() {
  const [unlock, setUnlock] = useState(0);
  return (
    <Section id="learning-achievements" title="Achievements and stickers"
      description="Badges are drawn in code in four tiers (bronze, silver, gold, legendary purple), a light crossing them now and then, and grey with a lock until earned, with the way to the next tier. Stickers are collected: earned (die-cut, tilted), new (shine and tag), golden, and missing (a silhouette).">
      <Demo label="BadgeArt: tiers">
        <Cell label="bronze"><BadgeArt tier="bronze" icon={<Footprints aria-hidden />} ribbon="Niv 1" /></Cell>
        <Cell label="silver"><BadgeArt tier="silver" icon={<BookOpen aria-hidden />} ribbon="Niv 2" /></Cell>
        <Cell label="gold"><BadgeArt tier="gold" icon={<Award aria-hidden />} ribbon="Niv 3" /></Cell>
        <Cell label="legendary"><BadgeArt tier="legendary" icon={<Sparkles aria-hidden />} ribbon="Niv 4" /></Cell>
        <Cell label="locked"><BadgeArt locked icon={<Award aria-hidden />} /></Cell>
        <Cell label="sizes"><span className="flex items-end gap-3"><BadgeArt size={40} tier="gold" icon={<Zap aria-hidden />} /><BadgeArt size={96} tier="gold" icon={<Zap aria-hidden />} /></span></Cell>
      </Demo>
      <Demo label="AchievementTile" className="grid gap-4 lg:grid-cols-2">
        <AchievementTile tier="bronze" level={1} icon={<Footprints aria-hidden />} title="Primii pași" description="Termină 5 lecții." progress={{ value: 3, max: 5 }} />
        <AchievementTile tier="silver" level={2} icon={<BookOpen aria-hidden />} title="Cititor" description="Învață 50 de cuvinte." progress={{ value: 32, max: 50 }} />
        <AchievementTile tier="gold" level={3} icon={<Award aria-hidden />} title="Campion" description="Ai strâns 30 de stele." />
        <AchievementTile tier="legendary" level={4} icon={<Sparkles aria-hidden />} title="Legendar" description="Toate nivelurile cu trei stele." />
        <AchievementTile locked icon={<Zap aria-hidden />} title="Fulger" description="Câștigă 100 XP într-o zi." progress={{ value: 40, max: 100 }} />
        <div className="grid gap-3">
          <AchievementTile key={unlock} tier="gold" level={1} icon={<Zap aria-hidden />} title="Fulger" description="Câștigă 100 XP într-o zi." justUnlocked />
          <Button variant="neutral" size="sm" className="justify-self-start" leading={<RotateCcw aria-hidden />} onClick={() => setUnlock((u) => u + 1)}>Deblochează din nou</Button>
        </div>
      </Demo>
      <Demo label="StickerTile: states" stage="muted">
        <StickerTile state="earned" art={<Sticker which="apple" />} name="Mărul" />
        <StickerTile state="new" art={<Sticker which="fish" />} name="Peștișorul" />
        <StickerTile state="golden" art={<Sticker which="sun" />} name="Soarele" />
        <StickerTile state="missing" art={<Sticker which="leaf" />} name="Frunza" />
        <StickerTile size="sm" state="earned" art={<Sticker which="flower" />} name="Floarea" />
        <StickerTile size="sm" state="missing" art={<Sticker which="flower" />} name="Floarea" />
      </Demo>
    </Section>
  );
}

function Celebrations() {
  const [confetti, setConfetti] = useState(0);
  const [xp, setXp] = useState(0);
  return (
    <Section id="learning-celebrations" title="Celebrations"
      description="A light confetti burst and a floating “+10 XP”. Short, bright and calm: about a second and a half, decorative only. Under reduced motion the confetti does not fire and the XP fades in place.">
      <Demo label="Confetti and XpBurst" stage="grid" className="relative grid min-h-64 place-items-center gap-4">
        <Confetti fire={confetti} />
        <XpBurst fire={xp}>+10 XP</XpBurst>
        <div className="relative z-40 flex flex-wrap justify-center gap-3 self-end">
          <Button variant="super" leading={<Sparkles aria-hidden />} onClick={() => setConfetti((c) => c + 1)}>Confetti</Button>
          <Button variant="gold" leading={<Zap aria-hidden />} onClick={() => setXp((c) => c + 1)}>+10 XP</Button>
        </div>
      </Demo>
    </Section>
  );
}

/* ---------- Lessons ---------- */

const WORDS: BankWord[] = [
  { id: 'a', text: 'mere' }, { id: 'b', text: 'Eu' }, { id: 'c', text: 'pâine' }, { id: 'd', text: 'mănânc' }, { id: 'e', text: 'beau' }, { id: 'f', text: 'lapte' },
];

function WordBankSection() {
  const [placed, setPlaced] = useState<string[]>(['b']);
  const sentence = placed.map((id) => WORDS.find((w) => w.id === id)?.text).join(' ');
  return (
    <Section id="learning-word-bank" title="Word bank"
      description="Tap-to-build: tiles wait in a bank; a tap glides one onto the answer line (a Motion layout animation) and leaves a ghost so nothing else jumps; a tap on the line sends it back. After the check the line turns green, or shakes gently.">
      <Demo label="WordTile: states">
        <Cell label="idle"><WordTile>mere</WordTile></Cell>
        <Cell label="pressed"><WordTile data-pressed="true">mere</WordTile></Cell>
        <Cell label="selected"><WordTile state="selected">mere</WordTile></Cell>
        <Cell label="placed (ghost)"><WordTile state="placed">mere</WordTile></Cell>
        <Cell label="correct"><WordTile state="correct">mere</WordTile></Cell>
        <Cell label="not yet"><WordTile state="not-yet">mere</WordTile></Cell>
        <Cell label="disabled"><WordTile state="disabled">mere</WordTile></Cell>
      </Demo>
      <Demo label="Try it" note="Keyboard: Tab to a tile, Enter; focus moves to the next tile." stage="grid" className="block">
        <WordBuilder className="mx-auto max-w-xl" words={WORDS} placed={placed} onPlacedChange={setPlaced} />
        <p className="mt-4 text-center text-small text-muted-foreground">Răspuns: <strong className="text-heading">{sentence || '…'}</strong></p>
      </Demo>
      <Demo label="After the check" className="grid gap-6 lg:grid-cols-2">
        <div className="grid gap-2">
          <span className="text-caption font-bold text-subtle">correct</span>
          <AnswerLine words={WORDS} placed={['b', 'd', 'a']} state="correct" onRemove={() => undefined} rows={1} />
        </div>
        <div className="grid gap-2">
          <span className="text-caption font-bold text-subtle">not yet</span>
          <AnswerLine words={WORDS} placed={['b', 'e', 'a']} state="not-yet" onRemove={() => undefined} rows={1} />
        </div>
        <div className="grid gap-2 lg:col-span-2">
          <span className="text-caption font-bold text-subtle">bank, disabled</span>
          <WordBank words={WORDS} placed={['b']} onPick={() => undefined} disabled layoutPrefix="disabled-demo" />
        </div>
      </Demo>
    </Section>
  );
}

const CHOICES: PictureChoiceOption[] = [
  { id: 'apple', label: 'mărul', picture: <Apple /> },
  { id: 'fish', label: 'peștele', picture: <Fish /> },
  { id: 'sun', label: 'soarele', picture: <Sun /> },
  { id: 'leaf', label: 'frunza', picture: <Leaf /> },
];

function Choices() {
  const [value, setValue] = useState<string | null>(null);
  return (
    <Section id="learning-choices" title="Picture choices"
      description="Picture cards in a radio group: arrows move, number keys pick (the number sits in the corner). Selected is blue; after the check the choice turns green, or soft red with a gentle shake while the right one lights up.">
      <Demo label="PictureChoice: states" className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <PictureChoice label="idle" picture={<Apple />} hint={1} />
        <PictureChoice label="pressed" picture={<Apple />} hint={2} data-pressed="true" />
        <PictureChoice state="selected" label="selected" picture={<Fish />} hint={3} />
        <PictureChoice state="correct" label="correct" picture={<Sun />} hint={4} />
        <PictureChoice state="not-yet" label="not yet" picture={<Leaf />} hint={5} />
        <PictureChoice state="disabled" label="disabled" picture={<Flower />} hint={6} />
      </Demo>
      <Demo label="Try it: Care este „peștele”?" note="Focus a card, then use 1–4 or the arrows." stage="grid" className="block">
        <PictureChoiceGrid choices={CHOICES} value={value} onValueChange={setValue} />
      </Demo>
      <Demo label="After the check: not yet, the right one shown" className="block">
        <PictureChoiceGrid choices={CHOICES} value="apple" onValueChange={() => undefined} result="not-yet" correctId="fish" />
      </Demo>
    </Section>
  );
}

function LessonChrome() {
  const [shields, setShields] = useState(3);
  return (
    <Section id="learning-lesson-chrome" title="Lesson header, check bar and feedback"
      description="The frame of a lesson: a close X, the lesson’s progress and a stat on top; SKIP and CHECK at the bottom (CHECK waits for an answer); after a check, the feedback sheet slides up: green “Bravo!” or soft red “Aproape!” with the right answer, and CONTINUE.">
      <Demo label="LessonHeader" stage="grid" className="block">
        <LessonHeader progress={0.45} onClose={() => undefined} stat={<StatPill kind="hearts" value={shields} size="sm" />} />
        <LessonHeader progress={0.8} tone="purple" onClose={() => undefined} stat={<StatPill kind="xp" value={40} size="sm" />} />
        <div className="mt-3 flex justify-center"><Button size="sm" variant="neutral" leading={<HeartIcon className="size-4" />} onClick={() => setShields((s) => s + 1)}>+1 scut</Button></div>
      </Demo>
      <Demo label="CheckBar: no answer yet / ready / without skip" className="grid gap-4 overflow-hidden p-0" stage="grid">
        <CheckBar placement="static" canCheck={false} onCheck={() => undefined} onSkip={() => undefined} />
        <CheckBar placement="static" canCheck onCheck={() => undefined} onSkip={() => undefined} />
        <CheckBar placement="static" canCheck onCheck={() => undefined} checkLabel="Continuă" className="rounded-b-2xl" />
      </Demo>
      <Demo label="FeedbackSheet: correct" className="block overflow-hidden p-0" stage="grid">
        <FeedbackSheet open placement="inline" status="correct" onContinue={() => undefined}>„Eu mănânc mere” înseamnă „I eat apples”.</FeedbackSheet>
      </Demo>
      <Demo label="FeedbackSheet: not yet" className="block overflow-hidden p-0" stage="grid">
        <FeedbackSheet open placement="inline" status="not-yet" answer="Eu mănânc mere" onContinue={() => undefined} />
      </Demo>
    </Section>
  );
}

type Exercise =
  | { kind: 'build'; prompt: string; source: string; words: BankWord[]; answer: string }
  | { kind: 'choose'; prompt: string; choices: PictureChoiceOption[]; correct: string; answer: string };
const EXERCISES: Exercise[] = [
  { kind: 'build', prompt: 'Scrie în română', source: 'I eat apples', words: WORDS.slice(0, 5), answer: 'Eu mănânc mere' },
  { kind: 'choose', prompt: 'Care este „peștele”?', choices: CHOICES, correct: 'fish', answer: 'peștele' },
  {
    kind: 'build', prompt: 'Scrie în română', source: 'The sun is yellow', answer: 'Soarele e galben',
    words: [{ id: 's', text: 'Soarele' }, { id: 'v', text: 'verde' }, { id: 'e', text: 'e' }, { id: 'l', text: 'Luna' }, { id: 'g', text: 'galben' }],
  },
];

function MiniLesson() {
  const [index, setIndex] = useState(0);
  const [placed, setPlaced] = useState<string[]>([]);
  const [choice, setChoice] = useState<string | null>(null);
  const [result, setResult] = useState<'idle' | 'correct' | 'not-yet'>('idle');
  const [byKeyboard, setByKeyboard] = useState(false);
  const [xp, setXp] = useState(0);
  const [burst, setBurst] = useState(0);
  const [misses, setMisses] = useState(0);
  const ex = EXERCISES[index];
  const done = !ex;

  const restart = () => { setIndex(0); setPlaced([]); setChoice(null); setResult('idle'); setXp(0); setMisses(0); };
  const canCheck = ex ? (ex.kind === 'build' ? placed.length > 0 : choice != null) : false;
  const check = (e: MouseEvent<HTMLButtonElement>) => {
    if (!ex) return;
    const ok = ex.kind === 'build'
      ? placed.map((id) => ex.words.find((w) => w.id === id)?.text).join(' ') === ex.answer
      : choice === ex.correct;
    setByKeyboard(e.detail === 0);
    setResult(ok ? 'correct' : 'not-yet');
    if (ok) { setXp((x) => x + 10); setBurst((b) => b + 1); } else setMisses((m) => m + 1);
  };
  const next = () => {
    // not yet: try the same one again, calmly; correct: move on
    if (result === 'correct') setIndex((i) => i + 1);
    setPlaced([]); setChoice(null); setResult('idle');
  };

  return (
    <Section id="learning-mini-lesson" title="Mini lesson"
      description="Everything together: build a sentence from the word bank or pick a picture, CHECK, the feedback sheet, CONTINUE. A “not yet” simply comes back to try again; at the end, the level summary.">
      <Demo label="Interactive" note="Try a wrong answer too." className="block p-0">
        <div className="slab-border relative mx-auto flex h-[680px] max-w-3xl flex-col overflow-hidden rounded-3xl bg-background">
          {done ? (
            <div className="grid flex-1 place-items-center overflow-y-auto px-6 py-8">
              <LevelCompleteCard
                stars={3 - Math.min(2, misses)}
                subtitle="Ai învățat cuvinte noi."
                stats={[
                  { label: 'Stele', value: 3 - Math.min(2, misses), icon: <StarIcon />, tone: 'gold' },
                  { label: 'Cuvinte', value: 7, icon: <BookOpen aria-hidden />, tone: 'blue' },
                  { label: 'XP', value: xp, icon: <BoltIcon />, tone: 'green' },
                ]}
                onContinue={restart}
                onReplay={restart}
              />
            </div>
          ) : (
            <>
              <LessonHeader progress={index / EXERCISES.length} onClose={restart} stat={<StatPill kind="xp" value={xp} size="sm" />} />
              <div className="relative flex-1 overflow-y-auto px-6 pb-40 pt-6">
                <XpBurst fire={burst}>+10 XP</XpBurst>
                <div className="mx-auto grid max-w-xl gap-6">
                  <h3 className="text-h1 font-black text-heading">{ex.prompt}</h3>
                  {ex.kind === 'build' ? (
                    <>
                      <p className="inline-flex items-center gap-3 justify-self-start rounded-2xl border-2 border-border px-4 py-3 text-body font-bold text-heading">
                        <Volume2 aria-hidden className="size-6 text-link" /> {ex.source}
                      </p>
                      <WordBuilder key={index} words={ex.words} placed={placed} onPlacedChange={setPlaced} state={result} />
                    </>
                  ) : (
                    <PictureChoiceGrid choices={ex.choices} value={choice} onValueChange={setChoice} result={result} />
                  )}
                </div>
              </div>
              <CheckBar className="absolute inset-x-0 bottom-0" placement="static" inert={result !== 'idle'} canCheck={canCheck} onCheck={check} onSkip={() => { setIndex((i) => i + 1); setPlaced([]); setChoice(null); }} />
              <FeedbackSheet open={result !== 'idle'} placement="contained" status={result === 'correct' ? 'correct' : 'not-yet'} answer={ex.answer} focusOnOpen={byKeyboard} onContinue={next}>
                {result === 'correct' && ex.kind === 'build' ? `„${ex.answer}” = „${ex.source}”.` : undefined}
              </FeedbackSheet>
            </>
          )}
        </div>
      </Demo>
    </Section>
  );
}

const NODE_STATES: PathNodeState[] = ['locked', 'available', 'current', 'completed', 'perfect'];
const NODE_KINDS: PathNodeKind[] = ['lesson', 'bonus', 'boss', 'chest'];

function PathNodes() {
  return (
    <Section id="learning-path-nodes" title="Path nodes"
      description="Levels on the path are round 3D keys with a gloss. Locked is grey with its own sign in grey (tapping it explains, kindly); available wears the unit colour; current bounces in a grey progress ring under a START bubble, a light crossing its face now and then; completed is gold with a star or a crown; perfect shines. Chest, boss and bonus nodes share the states.">
      <Demo label="Kinds × states" stage="grid" className="block overflow-x-auto">
        <div className="grid min-w-[720px] grid-cols-[90px_repeat(5,minmax(0,1fr))] items-center gap-y-6">
          <span />
          {NODE_STATES.map((s) => <span key={s} className="text-center text-caption font-extrabold uppercase tracking-[0.08em] text-subtle">{s}</span>)}
          {NODE_KINDS.map((k) => (
            <div key={k} className="contents">
              <span className="text-small font-extrabold capitalize text-heading">{k}</span>
              {NODE_STATES.map((s) => (
                <span key={s} className={`grid place-items-center ${s === 'current' ? 'pt-12' : ''}`}>
                  <PathNode kind={k} state={s} label={`${k} ${s}`} progress={0.6} crown={false} startLabel={k === 'chest' ? 'Deschide' : 'Start'} />
                </span>
              ))}
            </div>
          ))}
        </div>
      </Demo>
      <Demo label="Unit colours (available) and a crowned lesson" className="gap-6">
        {TONES.map((t) => <Cell key={t} label={t}><PathNode state="available" tone={t} label={t} /></Cell>)}
        <Cell label="completed + crown"><PathNode state="completed" crown label="crown" /></Cell>
        <Cell label="pressed"><PathNode state="available" label="pressed" data-pressed="true" /></Cell>
      </Demo>
      <Demo label="UnitBanner" className="grid gap-4">
        <UnitBanner tone="green" eyebrow="Secțiunea 1 · Unitatea 2" title="Fructe și legume" onGuidebook={() => undefined} />
        <UnitBanner tone="blue" eyebrow="Secțiunea 1 · Unitatea 3" title="Animale din apă" onGuidebook={() => undefined} />
        <UnitBanner tone="purple" eyebrow="Secțiunea 2 · Unitatea 1" title="Culori" />
        <UnitBanner tone="streak" eyebrow="Secțiunea 2 · Unitatea 2" title="Numere până la 10" onGuidebook={() => undefined} />
        <UnitBanner tone="gold" eyebrow="Recapitulare" title="Tot ce ai învățat" onGuidebook={() => undefined} />
      </Demo>
      <Demo label="LessonPopover" note="What a node opens: available, gold (completed), locked, a chest." stage="muted" className="items-start">
        <LessonPopover title="Fructe" detail="Nivelul 3 din 5" state="current" tone="green" />
        <LessonPopover title="Culori" detail="Nivelul 2 din 5" state="completed" tone="green" />
        <LessonPopover title="Animale" state="locked" />
        <LessonPopover title="Cufăr" detail="O surpriză te așteaptă" state="current" kind="chest" tone="blue" />
      </Demo>
    </Section>
  );
}

const PATH_START: PathItem[] = [
  { id: 'p1', title: 'Salut!', state: 'completed', crown: true },
  { id: 'p2', title: 'Culori', state: 'perfect' },
  { id: 'p3', title: 'Fructe', state: 'current', progress: 0.34 },
  { id: 'p4', title: 'Animale', state: 'locked' },
  { id: 'c1', title: 'Cufăr', kind: 'chest', state: 'locked' },
  { id: 'p5', title: 'Bonus: numere', kind: 'bonus', state: 'locked' },
  { id: 'p6', title: 'Mâncare', state: 'locked' },
  { id: 'b1', title: 'Marea provocare', kind: 'boss', state: 'locked' },
];

function LearningPathSection() {
  const [items, setItems] = useState(PATH_START);
  const [opened, setOpened] = useState(0);
  const start = (id: string) => {
    const i = items.findIndex((it) => it.id === id);
    const it = items[i];
    if (!it || it.state !== 'current') return;
    const progress = it.kind === 'chest' ? 1 : (it.progress ?? 0) + 0.34;
    if (progress < 0.99) {
      setItems(items.map((x) => (x.id === id ? { ...x, progress } : x)));
      return;
    }
    if (it.kind === 'chest') setOpened((n) => n + 1);
    setItems(items.map((x, j): PathItem => (j === i ? { ...x, state: 'completed', progress: undefined } : j === i + 1 ? { ...x, state: 'current', progress: 0 } : x)));
  };
  return (
    <Section id="learning-path" title="Learning path"
      description="The unit banner (a page with several units makes it sticky with bannerClassName) and a zig-zag column of nodes. Tap a node for its popover; START on the current one fills its ring (three times completes it and opens the next). Reach the chest and open it.">
      <Demo label="Interactive" stage="muted" className="block">
        <div className="relative mx-auto max-w-md">
          <Confetti fire={opened} />
          <LearningPath unit={{ eyebrow: 'Secțiunea 1 · Unitatea 2', title: 'Fructe și legume', tone: 'brand' }} items={items} onStart={start} onGuidebook={() => undefined} />
          <div className="flex justify-center"><Button variant="neutral" size="sm" leading={<RotateCcw aria-hidden />} onClick={() => setItems(PATH_START)}>Din nou</Button></div>
        </div>
      </Demo>
      <Demo label="Another unit colour" stage="muted" className="block">
        <LearningPath className="mx-auto max-w-md" unit={{ eyebrow: 'Secțiunea 2 · Unitatea 1', title: 'Culori', tone: 'purple' }}
          items={[{ id: 'q1', title: 'Roșu', state: 'completed' }, { id: 'q2', title: 'Albastru', state: 'current', progress: 0.66 }, { id: 'q3', title: 'Galben', state: 'locked' }, { id: 'q4', title: 'Cufăr', kind: 'chest', state: 'locked' }]} />
      </Demo>
    </Section>
  );
}

function LevelComplete() {
  const [k, setK] = useState(0);
  return (
    <Section id="learning-level-complete" title="Level complete"
      description="The end of a level: the stars pop in one by one, a title, three stat tiles (stars, words practised, XP; time is never shown) and CONTINUE, with a soft confetti.">
      <Demo label="LevelCompleteCard" stage="grid" className="relative grid gap-6 py-10">
        <LevelCompleteCard
          key={k}
          stars={2}
          subtitle="Ai învățat 8 cuvinte noi."
          stats={[
            { label: 'Stele', value: 2, icon: <StarIcon />, tone: 'gold' },
            { label: 'Cuvinte', value: 8, icon: <BookOpen aria-hidden />, tone: 'blue' },
            { label: 'XP', value: 30, icon: <BoltIcon />, tone: 'green' },
          ]}
          onContinue={() => setK((x) => x + 1)}
          onReplay={() => setK((x) => x + 1)}
        />
      </Demo>
      <Demo label="Small pieces it uses" className="items-end gap-6">
        <Cell label="ChestArt"><ChestArt size={56} state="open" /></Cell>
        <Cell label="icons"><span className="flex gap-2"><FlameIcon /><GemIcon /><HeartIcon /><BoltIcon /><StarIcon /><StarIcon empty /></span></Cell>
      </Demo>
    </Section>
  );
}

const LEAGUE_TIERS: LeagueTier[] = ['bronze', 'silver', 'gold', 'sapphire', 'ruby', 'emerald', 'amethyst', 'pearl', 'obsidian', 'diamond'];
const LEAGUE_NAMES = ['Vulpița Fulger', 'Melcul Turbo', 'Bufnița Isteață', 'Tu', 'Ariciul Rapid', 'Broscuța Săltăreață', 'Ursul Somnoros', 'Pisica Ninja', 'Iepurașul Zvăpăiat', 'Cârtița Curajoasă'];

function League() {
  const [youXp, setYouXp] = useState(212);
  const [ladder, setLadder] = useState(0);
  const rows: LeagueRow[] = LEAGUE_NAMES.map((name, i) => ({ id: name, name, xp: name === 'Tu' ? youXp : 420 - i * 41, you: name === 'Tu' }))
    .sort((a, b) => b.xp - a.xp);
  return (
    <Section id="learning-league" title="League"
      description="The weekly league: an emblem per tier (the current one in its own outline with its sign, those passed plain, those ahead locked), the ladder (still, all there from the start), then the table, best first: medals for the first three, places numbered in their zone's colour, each zone marked by its words between arrows, the player's row tinted in its zone's colour and moving with a spring when its rank changes.">
      <Demo label="LeagueEmblem: the ten tiers as the current league (own shape and sign, two still bands of light), then passed (plain) and ahead (locked)" className="flex flex-wrap items-end gap-3">
        {LEAGUE_TIERS.map((t) => <LeagueEmblem key={t} tier={t} size={56} />)}
        <LeagueEmblem tier="gold" size={40} look="plain" />
        <LeagueEmblem tier="diamond" size={40} look="locked" />
      </Demo>
      <Demo label="LeagueLadder: the row of leagues popping in, the child's own last, floating" className="grid gap-3">
        <LeagueLadder key={ladder} tiers={LEAGUE_TIERS.slice(0, 7)} current="gold" />
        <Button variant="neutral" size="sm" className="justify-self-center" leading={<RotateCcw aria-hidden />} onClick={() => setLadder((n) => n + 1)}>Din nou</Button>
      </Demo>
      <Demo label="LeagueTable: try it" stage="muted" className="grid max-w-md gap-3">
        <LeagueTable rows={rows} promote={3} demote={3} />
        <div className="flex gap-3">
          <Button variant="gold" size="sm" onClick={() => setYouXp((x) => x + 60)}>+60 XP</Button>
          <Button variant="neutral" size="sm" leading={<RotateCcw aria-hidden />} onClick={() => setYouXp(212)}>Din nou</Button>
        </div>
      </Demo>
    </Section>
  );
}

export const LEARNING_SECTIONS: RunbookSection[] = [
  { id: 'learning-progress-bars', title: 'Progress bars', group: 'Progress', Component: ProgressBars },
  { id: 'learning-rings-steps', title: 'Rings, steps, trails', group: 'Progress', Component: RingsSteps },
  { id: 'learning-icons', title: 'Icon set', group: 'Rewards', Component: Icons },
  { id: 'learning-stats', title: 'Stats and streaks', group: 'Rewards', Component: Stats },
  { id: 'learning-quests-chests', title: 'Quests and chests', group: 'Rewards', Component: QuestsChests },
  { id: 'learning-league', title: 'League', group: 'Rewards', Component: League },
  { id: 'learning-achievements', title: 'Achievements, stickers', group: 'Rewards', Component: Achievements },
  { id: 'learning-celebrations', title: 'Celebrations', group: 'Rewards', Component: Celebrations },
  { id: 'learning-word-bank', title: 'Word bank', group: 'Lessons', Component: WordBankSection },
  { id: 'learning-choices', title: 'Picture choices', group: 'Lessons', Component: Choices },
  { id: 'learning-lesson-chrome', title: 'Header, check bar, feedback', group: 'Lessons', Component: LessonChrome },
  { id: 'learning-mini-lesson', title: 'Mini lesson', group: 'Lessons', Component: MiniLesson },
  { id: 'learning-path-nodes', title: 'Path nodes', group: 'Lessons', Component: PathNodes },
  { id: 'learning-path', title: 'Learning path', group: 'Lessons', Component: LearningPathSection },
  { id: 'learning-level-complete', title: 'Level complete', group: 'Lessons', Component: LevelComplete },
];
