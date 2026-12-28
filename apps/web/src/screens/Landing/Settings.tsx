import { useEffect, useId, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Activity, CircleCheck, CloudDownload, Lightbulb, LoaderCircle, Lock, Palette, RefreshCw, School, SquarePlus, Trash2, Users, Volume2 } from 'lucide-react';
import {
  Button, Dialog, DialogContent, DialogTitle, RadioGroup, RadioGroupItem, SegmentedControl, SegmentedControlItem,
  Sheet, SheetBody, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger, Switch, THEMES, cn, isThemeId,
} from '@poiana/ui';
import { useSettings } from '@/platform/settings/settingsStore';
import { resolveTheme, themeChosen, type ThemeSetting } from '@/platform/settings/theme';
import { setClassroomMode } from '@/platform/settings/classroom';
import { useOfflineStore } from '@/platform/offline/sw-register';
import { look } from '@/platform/offline/copy';
import { BUILD } from '@/platform/version/build';
import { useHomeWay } from '@/platform/offline/homeScreen';
import { diagnosticsRequested } from '@/platform/perf/perf';
import { audio } from '@/platform/audio/recorded';
import { Diagnostics } from '@/ui/Diagnostics';
import type { Locale } from '@poiana/shared';
import { several } from '@/platform/storage/who';
import { CINE_PATH, CONT_PATH, FRESH_PATH, WHO_WORDS } from '@/screens/Family/words';
import { HOME_PATH, HOME_TITLE } from './HomeSteps';
import { Swatches } from './Swatches';
import '@/design/ui.css';

/** The three loudness steps to pick from (in place of a slider, which a menu's keys cannot reach). */
const LEVELS = [['low', 0.3], ['mid', 0.6], ['high', 1]] as const;
/**
 * Whether anything can speak in this language: the recorded lines, or a voice of the device where the app uses one (the
 * games read their start cards and the tip after a loss with it, those for the smallest all their lines, games/kit/voice.tsx). It decides whether the voice's rows can be
 * used: they were greyed out while a device's voice was speaking, so a parent could not turn it down or off.
 */
function useCanSpeak(locale: Locale): boolean {
  const recorded = audio.hasVoice(locale);
  const [device, setDevice] = useState<Locale | null>(null);
  useEffect(() => {
    let live = true;
    void audio.voiceAvailable(locale).then((can) => { if (live) setDevice(can ? locale : null); });
    return () => { live = false; };
  }, [locale]);
  return recorded || device === locale;
}

type Level = (typeof LEVELS)[number][0];
/** The step a saved volume shows as: 0.8 (what a new device has) and 0.4 are the middle and the low step of before. */
const levelOf = (v: number): Level => (v <= 0.45 ? 'low' : v <= 0.8 ? 'mid' : 'high');

/** A switch as a row of a group's card: its name (and a note) on the left, the switch at the end. */
const ROW = 'min-h-13 items-center justify-between gap-4 px-4 py-2';

/**
 * The device's settings for the library pages, as one panel under the bar's gear (D-132; a menu with nested menus
 * before, D-128): it slides in from the right on a laptop and up from the bottom on a phone, and everything is in it at
 * once, in five groups (the look, the class, the sound, the help in the games, offline and updates), each a card of rows. Motion follows the
 * system's own setting (the group that chose it was taken out, D-147). Nothing opens to the
 * side and nothing is two levels deep. Then the way to the adult area and the reset. Every change applies and stays at
 * once (no Save key, doc 04 §C.2). The gear itself becomes the trigger once this chunk has come in (on first press),
 * and stays mounted from then on.
 */
export default function Settings({ gear, startOpen }: { gear: ReactElement; startOpen: boolean }) {
  const { t } = useTranslation(['shell', 'common']);
  const s = useSettings();
  // `?diag=1` opens the diagnostics (doc 11 §D.4) in place of the panel; they are a table, not rows
  const [diag, setDiag] = useState(() => startOpen && diagnosticsRequested());
  const [open, setOpen] = useState(startOpen && !diag);
  // What the panel leads to (the diagnostics) opens once the panel has slid away: it came up while
  // the panel was still leaving, one's words over the other's. Not over the panel: a sheet and a dialog each keep their
  // own list of open windows, so Escape closes the lower one, and the page under both stays dead once they are gone.
  // (a clock as well: should the panel's way out never be reported as over, they must still come. After it, some
  // drawn frames too while the panel is still there: on a slow tablet the way out took longer than the clock, and both stood)
  const next = useRef<{ open(): void; late: number } | null>(null);
  const openNext = () => { const n = next.current; next.current = null; if (n) { window.clearTimeout(n.late); n.open(); } };
  const leadTo = (open: () => void) => {
    let frames = 0;
    const look = () => {
      const mine = next.current;
      if (mine && ++frames < 20 && document.querySelector('[data-slot="sheet-content"]')) requestAnimationFrame(look); else openNext();
    };
    next.current = { open, late: window.setTimeout(look, 500) };
    setOpen(false);
  };
  const onGone = (e: Event) => { if (next.current) { e.preventDefault(); openNext(); } };
  // the key they were opened with is no more, so the focus goes back to the gear (it was left on nothing)
  const key = useRef<HTMLButtonElement>(null);
  const toGear = (e: Event) => { e.preventDefault(); key.current?.focus({ preventScroll: true }); };
  const navigate = useNavigate();
  const offline = useOfflineStore((o) => o.state);
  const noVoice = !useCanSpeak(s.locale);
  const theme = resolveTheme(s.theme);
  // (switching high contrast off gives back the look it was switched on from)
  const [lookBefore, setLookBefore] = useState<ThemeSetting>('light');
  const setContrast = (on: boolean) => {
    if (on) setLookBefore(theme === 'dark' ? 'dark' : 'light');
    themeChosen();
    s.set('theme', on ? 'contrast' : lookBefore);
  };
  // the adults' corner, never in classroom mode (doc 21 T21)
  const adults = !s.classroomMode;
  // (behind the adults' gate; where several children play it stands only there, each child by their face)
  const reset = s.activeClassId === 'local' && !several();
  const homeWay = useHomeWay();
  const volume = (key: 'sfxVolume' | 'voiceVolume', kind: 'sfx' | 'voice', label: string, disabled: boolean) => (
    <Steps label={label} disabled={disabled} value={levelOf(s[key])}
      options={LEVELS.map(([id]) => [id, t(`settings.volume.${id}`)])}
      onChange={(v) => {
        const l = LEVELS.find(([id]) => id === v);
        if (l) { s.set(key, l[1]); void audio.sample(kind); }
      }} />
  );

  return (
    <>
      <Sheet open={open} onOpenChange={setOpen}>
        {/* the gear is the trigger, so focus goes back to it on close */}
        <SheetTrigger ref={key} asChild>{gear}</SheetTrigger>
        <SheetContent data-testid="settings-sheet" onCloseAutoFocus={onGone} closeLabel={t('common:dialog.close')}>
          <SheetHeader>
            <SheetTitle>{t('header.settings')}</SheetTitle>
            <SheetDescription>{t('settings.overline')}</SheetDescription>
          </SheetHeader>
          <SheetBody last className="grid grid-cols-1 content-start gap-5">
            <Group icon={<Palette />} tone="bg-purple-500" label={t('settings.theme')}>
              <RadioGroup aria-label={t('welcome.themePicker')} value={isThemeId(s.brand) ? s.brand : 'poiana'} onValueChange={(v) => { if (isThemeId(v)) s.set('brand', v); }}
                className="grid-cols-1 gap-0">
                {THEMES.map((th) => (
                  <RadioGroupItem key={th.id} value={th.id} rowClassName="min-h-11 flex-row-reverse items-center justify-between gap-3 px-4 py-1.5 max-[19rem]:gap-1 max-[19rem]:px-2"
                    label={<span className="flex items-center gap-3 max-[19rem]:gap-1.5 max-[12rem]:flex-col max-[12rem]:items-start max-[12rem]:gap-0 max-[12rem]:text-caption max-[12rem]:tracking-tight"><Swatches colors={th.swatches} />{th.name}</span>} />
                ))}
              </RadioGroup>
              <Switch rowClassName={ROW} label={t('welcome.themeDark')} checked={theme === 'dark'} onCheckedChange={(v) => { themeChosen(); s.set('theme', v ? 'dark' : 'light'); }} />
              <Switch rowClassName={ROW} label={t('welcome.themeContrast')} description={t('welcome.themeContrastHelper')} checked={theme === 'contrast'} onCheckedChange={setContrast} />
            </Group>
            {/* class mode is for a classroom's big screen: offered from a laptop up (D-153); a smaller screen that already has it on keeps the switch, to turn it off */}
            <Group icon={<School />} tone="bg-blue-500" label={t('settings.groupClass')} className={s.classroomMode ? undefined : 'max-lg:hidden'}>
              <Switch rowClassName={ROW} label={t('header.classroom')} description={t('settings.classroomHelper')} checked={s.classroomMode} onCheckedChange={(v) => setClassroomMode(v)} />
            </Group>
            <Group icon={<Volume2 />} tone="bg-green-500" label={t('settings.groupSound')}>
              <Switch rowClassName={ROW} label={t('settings.sound')} checked={!s.muted} onCheckedChange={(v) => s.set('muted', !v)} />
              {volume('sfxVolume', 'sfx', t('settings.sfxVolume'), s.muted)}
              <Switch rowClassName={ROW} label={t('settings.voice')} disabled={noVoice}
                description={noVoice ? t(s.locale === 'en' ? 'settings.voiceUnavailable' : 'settings.voiceMissing') : undefined}
                checked={s.voiceEnabled && !noVoice} onCheckedChange={(v) => s.set('voiceEnabled', v)} />
              {volume('voiceVolume', 'voice', t('settings.voiceVolume'), !s.voiceEnabled || noVoice)}
            </Group>
            {/* how soon the friend comes when a child is stuck in a game (D-274): „mult” is the way he comes by himself; in class he waits longer either way */}
            <Group icon={<Lightbulb />} tone="bg-orange-500" label={t('settings.groupHints')}>
              <Steps label={t('settings.autoHints')} value={s.autoHints === 'off' ? 'little' : 'much'} onChange={(v) => s.set('autoHints', v === 'little' ? 'off' : 'auto')}
                options={[['much', t('settings.helpMuch')], ['little', t('settings.helpLittle')]]} />
              <p className="px-4 pb-2.5 text-caption font-bold text-muted-foreground">{t('settings.autoHintsHelper')}</p>
            </Group>
            {/* offline and updates (D-147; the bar's chip before): whether the games are saved on the device, and a key that
                looks for a newer version now (the app also does so by itself). A browser that cannot save
                the games for offline has neither, so the group is not shown there (D-148). */}
            {(offline === 'ready' || offline === 'preparing') && (
            <Group icon={<CloudDownload />} tone="bg-gold-500" label={t('offline.group')}>
              <OfflineRow state={offline} />
            </Group>
            )}
            {(diagnosticsRequested() || adults || reset) && (
              <div className="grid gap-2">
                {diagnosticsRequested() && <Button variant="quiet" block leading={<Activity />} onClick={() => leadTo(() => setDiag(true))}>{t('diag.title')}</Button>}
                {/* (no version line: product owner) */}
                {adults && homeWay && <Button variant="quiet" block className="h-auto min-h-11 py-2 whitespace-normal" leading={<SquarePlus />} onClick={() => leadTo(() => navigate(HOME_PATH))}>{HOME_TITLE[s.locale]}</Button>}
                {adults && <Button variant="quiet" block className="h-auto min-h-11 py-2 whitespace-normal" leading={<Users />} onClick={() => navigate(CINE_PATH)}>{WHO_WORDS[s.locale].title}</Button>}
                {adults && <Button variant="quiet" block leading={<Lock />} onClick={() => navigate(CONT_PATH)}>{t('settings.adultsLabel')}</Button>}
                {reset && <Button variant="danger" block leading={<Trash2 />} onClick={() => navigate(FRESH_PATH)}>{t('settings.reset')}</Button>}
              </div>
            )}
          </SheetBody>
        </SheetContent>
      </Sheet>
      <Dialog open={diag} onOpenChange={setDiag}>
        <DialogContent size="lg" onCloseAutoFocus={toGear} closeLabel={t('common:dialog.close')} aria-describedby={undefined}>
          <DialogTitle className="sr-only">{t('diag.title')}</DialogTitle>
          <Diagnostics />
        </DialogContent>
      </Dialog>
    </>
  );
}

/**
 * Offline and updates as one row (D-153; two stacked rows with an empty line kept under them before): a tile that says
 * where things stand (saved, saving, a new version), a title, and under it one line that is always filled: what the
 * version's date, or the answer to „Caută actualizări”. The app moves to a newer version by itself (D-279); here a grown-up
 * may look for one now, and as the open panel holds the page back, the key turns into „Actualizează”.
 */
function OfflineRow({ state: saved }: { state: 'ready' | 'preparing' }) {
  const { t, i18n } = useTranslation('shell');
  const available = useOfflineStore((o) => o.updateAvailable);
  const apply = useOfflineStore((o) => o.apply);
  const [state, setState] = useState<'idle' | 'checking' | 'latest' | 'downloading' | 'failed'>('idle');
  const check = async () => {
    setState('checking');
    try {
      const found = await look(() => setState('downloading'));
      setState(found === 'latest' ? 'latest' : found === 'newer' ? 'idle' : 'failed');
    } catch {
      setState('failed');
    }
  };
  const update = available && !!apply;
  const title = update ? t('update.available') : saved === 'ready' ? t('offline.statusReady') : t('offline.statusPreparing');
  const note = update ? t('update.detail')
    : state === 'checking' ? t('update.checking') : state === 'latest' ? t('update.latest') : state === 'downloading' ? t('update.downloading')
      : state === 'failed' ? t('update.failed') : BUILD === 'dev' ? t('offline.statusHint')
        : t('offline.version', { date: new Intl.DateTimeFormat(i18n.language, { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(BUILD)) });
  return (
    <div className="grid gap-3 px-3 pt-3 pb-2">
      <div className="flex items-center gap-3">
        <span aria-hidden className={cn('grid size-11 shrink-0 place-items-center rounded-xl [&_svg]:size-6',
          update ? 'bg-info-soft text-info-text' : saved === 'ready' ? 'bg-success-soft text-success-text' : 'bg-muted text-muted-foreground')}>
          {update ? <RefreshCw /> : saved === 'ready' ? <CircleCheck /> : <LoaderCircle className="animate-spin" />}
        </span>
        <div className="grid min-w-0 flex-1 gap-0.5">
          <p data-testid="offline-status" data-state={saved} className="text-body font-bold text-foreground">{title}</p>
          <p role="status" className="text-caption font-bold text-muted-foreground">{note}</p>
        </div>
      </div>
      {update
        ? <Button size="sm" block leading={<RefreshCw />} onClick={apply}>{t('update.apply')}</Button>
        : <Button variant="quiet" size="sm" block leading={<RefreshCw />} loading={state === 'checking'} onClick={() => void check()}>{t('update.check')}</Button>}
    </div>
  );
}

/** One group of the panel: a small coloured sign and its name, then a card of rows. */
function Group({ icon, tone, label, className, children }: { icon: ReactNode; tone: string; label: string; className?: string; children: ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className={cn('grid grid-cols-1 gap-2', className)}>
      <h3 id={id} className="flex items-center gap-2 px-1 text-small font-extrabold uppercase tracking-[0.08em] text-muted-foreground">
        <span aria-hidden className={cn('grid size-6 shrink-0 place-items-center rounded-md [&_svg]:size-3.5 [&_svg]:text-white', tone)}>{icon}</span>
        {label}
      </h3>
      {/* one card per group, its rows one under another with no lines between them (D-134; inset lines were tried and taken back, D-142) */}
      <div className="grid grid-cols-1 overflow-hidden rounded-2xl border-2 border-border py-1">{children}</div>
    </section>
  );
}

/** A choice of a few steps as a row: its name, then the steps side by side (a volume, the motion). */
function Steps({ label, value, options, onChange, disabled = false }: {
  label: string; value: string; options: Array<readonly [string, string]>; onChange(v: string): void; disabled?: boolean;
}) {
  const id = useId();
  return (
    <div className="grid grid-cols-1 gap-2 px-4 py-2.5 max-[19rem]:px-2">
      {/* a waiting row's name stays readable (the muted tone passes AA); its steps are what look off */}
      <span id={id} className={cn('text-body font-bold', disabled ? 'text-muted-foreground' : 'text-foreground')}>{label}</span>
      <SegmentedControl size="sm" block aria-labelledby={id} disabled={disabled} value={value} onValueChange={(v) => { if (v) onChange(v); }}>
        {options.map(([id2, name]) => <SegmentedControlItem key={id2} value={id2} className="max-[19rem]:min-w-0 max-[19rem]:px-0 max-[19rem]:text-[0.75rem] max-[19rem]:tracking-normal">{name}</SegmentedControlItem>)}
      </SegmentedControl>
    </div>
  );
}
