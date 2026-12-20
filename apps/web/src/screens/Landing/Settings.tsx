import { useState, type ReactElement, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Activity, Lightbulb, Lock, Palette, School, Trash2, Volume2 } from 'lucide-react';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader,
  AlertDialogTitle, Dialog, DialogContent, DialogTitle, DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuRadioGroup,
  DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger, DropdownMenuTrigger, THEMES, cn,
  isThemeId,
} from '@poiana/ui';
import { useSettings } from '@/platform/settings/settingsStore';
import { resolveTheme } from '@/platform/settings/theme';
import { setClassroomMode } from '@/platform/settings/classroom';
import { useOfflineStore } from '@/platform/offline/sw-register';
import { diagnosticsRequested } from '@/platform/perf/perf';
import { audio } from '@/platform/audio/AudioManager';
import { Diagnostics } from '@/ui/Diagnostics';
import { useProgress } from '@/platform/progress/progressStore';
import { showToast } from '@/ui/toastStore';
import { Swatches } from './Swatches';
import '@/design/ui.css';

/** The three loudness steps to pick from (in place of a slider, which a menu's keys cannot reach). */
const LEVELS = [['low', 0.4], ['mid', 0.8], ['high', 1]] as const;
type Level = (typeof LEVELS)[number][0];
const levelOf = (v: number): Level => LEVELS.reduce<(typeof LEVELS)[number]>((best, l) => (Math.abs(l[1] - v) < Math.abs(best[1] - v) ? l : best), LEVELS[0])[0];

/** A toggle or a choice changes the setting and leaves the menu open, so the change is seen in place. */
const stay = (e: Event) => e.preventDefault();

/**
 * The device's settings for the library pages (D-128), as a menu under the bar's gear with nested menus (product
 * owner): one short list (the look, the class, the sound, help and motion, each with its coloured sign) whose rows open
 * their own small menu to the side; then the way to the adult area and the reset. Every change applies and stays at
 * once (no Save key, doc 04 §C.2). The gear itself becomes the trigger once this chunk has come in (on first press),
 * and stays mounted from then on.
 */
export default function Settings({ gear, startOpen }: { gear: ReactElement; startOpen: boolean }) {
  const { t } = useTranslation(['shell', 'common']);
  const s = useSettings();
  // `?diag=1` opens the diagnostics (doc 11 §D.4) in place of the menu; they are a table, not menu rows
  const [diag, setDiag] = useState(() => startOpen && diagnosticsRequested());
  const [open, setOpen] = useState(startOpen && !diag);
  const [confirm, setConfirm] = useState(false);
  const navigate = useNavigate();
  const offline = useOfflineStore((o) => o.state);
  const noVoice = !audio.hasVoice(s.locale);
  const dark = resolveTheme(s.theme) === 'dark';
  // the adult area: the platform build only, never in classroom mode (doc 21 T21)
  const adults = import.meta.env.VITE_PLATFORM === 'on' && !s.classroomMode;
  const reset = s.activeClassId === 'local';
  const iPhone = typeof navigator !== 'undefined' && /iPhone/.test(navigator.userAgent);
  const levels = (key: 'sfxVolume' | 'voiceVolume', kind: 'sfx' | 'voice') => (
    <DropdownMenuRadioGroup value={levelOf(s[key])} onValueChange={(v) => {
      const l = LEVELS.find(([id]) => id === v);
      if (l) { s.set(key, l[1]); void audio.sample(kind); }
    }}>
      {LEVELS.map(([id]) => <DropdownMenuRadioItem key={id} value={id} onSelect={stay}>{t(`settings.volume.${id}`)}</DropdownMenuRadioItem>)}
    </DropdownMenuRadioGroup>
  );

  return (
    <>
      <DropdownMenu modal={false} open={open} onOpenChange={setOpen}>
        {/* the gear is the trigger, so the menu sits under it and focus goes back to it on close */}
        <DropdownMenuTrigger asChild>{gear}</DropdownMenuTrigger>
        <DropdownMenuContent data-testid="settings-sheet" aria-label={t('header.settings')} arrow align="end" alignOffset={-16} collisionPadding={4} className="w-64">
          <DropdownMenuLabel>{t('settings.overline')}</DropdownMenuLabel>
          <DropdownMenuSub>
            <Row icon={<Palette />} tone="bg-purple-500">{t('settings.theme')}</Row>
            <DropdownMenuSubContent collisionPadding={8} className="w-60">
              <DropdownMenuLabel>{t('welcome.themePicker')}</DropdownMenuLabel>
              <DropdownMenuRadioGroup value={isThemeId(s.brand) ? s.brand : 'poiana'} onValueChange={(v) => { if (isThemeId(v)) s.set('brand', v); }}>
                {THEMES.map((th) => (
                  <DropdownMenuRadioItem key={th.id} value={th.id} onSelect={stay}>
                    {th.name}<span className="ml-auto"><Swatches colors={th.swatches} /></span>
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
              <DropdownMenuSeparator />
              <DropdownMenuCheckboxItem checked={dark} onCheckedChange={(v) => s.set('theme', v ? 'dark' : 'light')} onSelect={stay}>
                {t('welcome.themeDark')}
              </DropdownMenuCheckboxItem>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
          <DropdownMenuSub>
            <Row icon={<School />} tone="bg-blue-500">{t('settings.groupClass')}</Row>
            <DropdownMenuSubContent collisionPadding={8} className="w-72">
              <DropdownMenuCheckboxItem checked={s.classroomMode} onCheckedChange={(v) => setClassroomMode(v)} onSelect={stay}>
                <Text label={t('header.classroom')} note={t('settings.classroomHelper')} />
              </DropdownMenuCheckboxItem>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
          <DropdownMenuSub>
            <Row icon={<Volume2 />} tone="bg-green-500">{t('settings.groupSound')}</Row>
            <DropdownMenuSubContent collisionPadding={8} className="w-72">
              <DropdownMenuCheckboxItem checked={!s.muted} onCheckedChange={(v) => s.set('muted', !v)} onSelect={stay}>{t('settings.sound')}</DropdownMenuCheckboxItem>
              <DropdownMenuSub>
                <DropdownMenuSubTrigger inset disabled={s.muted}>{t('settings.sfxVolume')}</DropdownMenuSubTrigger>
                <DropdownMenuSubContent collisionPadding={8}>{levels('sfxVolume', 'sfx')}</DropdownMenuSubContent>
              </DropdownMenuSub>
              <DropdownMenuSeparator />
              <DropdownMenuCheckboxItem checked={s.voiceEnabled && !noVoice} disabled={noVoice} onCheckedChange={(v) => s.set('voiceEnabled', v)} onSelect={stay}>
                <Text label={t('settings.voice')} note={noVoice ? t(s.locale === 'en' ? 'settings.voiceUnavailable' : 'settings.voiceMissing') : undefined} />
              </DropdownMenuCheckboxItem>
              <DropdownMenuSub>
                <DropdownMenuSubTrigger inset disabled={!s.voiceEnabled || noVoice}>{t('settings.voiceVolume')}</DropdownMenuSubTrigger>
                <DropdownMenuSubContent collisionPadding={8}>{levels('voiceVolume', 'voice')}</DropdownMenuSubContent>
              </DropdownMenuSub>
              <DropdownMenuSeparator />
              <DropdownMenuCheckboxItem checked={s.speakDirections} onCheckedChange={(v) => s.set('speakDirections', v)} onSelect={stay}>
                {t('settings.speakDirections')}
              </DropdownMenuCheckboxItem>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
          <DropdownMenuSub>
            <Row icon={<Lightbulb />} tone="bg-gold-500">{t('settings.groupHelp')}</Row>
            <DropdownMenuSubContent collisionPadding={8} className="w-64">
              {/* on keeps the automatic behaviour (on at home, on request in classroom mode); off turns them off */}
              <DropdownMenuCheckboxItem checked={s.autoHints !== 'off'} onCheckedChange={(v) => s.set('autoHints', v ? 'auto' : 'off')} onSelect={stay}>
                {t('settings.autoHints')}
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem checked={s.speed === 'slow'} onCheckedChange={(v) => s.set('speed', v ? 'slow' : 'normal')} onSelect={stay}>
                {t('settings.slowMotion')}
              </DropdownMenuCheckboxItem>
              <DropdownMenuSeparator />
              <DropdownMenuLabel>{t('settings.reducedMotion')}</DropdownMenuLabel>
              <DropdownMenuRadioGroup value={s.reducedMotion} onValueChange={(v) => s.set('reducedMotion', v as typeof s.reducedMotion)}>
                <DropdownMenuRadioItem value="system" onSelect={stay}>{t('settings.system')}</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="on" onSelect={stay}>{t('settings.yes')}</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="off" onSelect={stay}>{t('settings.no')}</DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
          {diagnosticsRequested() && (
            <DropdownMenuItem onSelect={() => setDiag(true)}>
              <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-lg bg-night-500 [&_svg]:size-4! [&_svg]:text-white!"><Activity /></span>
              {t('diag.title')}
            </DropdownMenuItem>
          )}
          {(adults || reset) && <DropdownMenuSeparator />}
          {adults && <DropdownMenuItem onSelect={() => navigate('/cont')}><Lock aria-hidden />{t('settings.adultsLabel')}</DropdownMenuItem>}
          {reset && <DropdownMenuItem variant="danger" onSelect={() => setConfirm(true)}><Trash2 aria-hidden />{t('settings.reset')}</DropdownMenuItem>}
          {/* no version line (product owner); only the notes that matter, when they apply */}
          {(offline === 'unavailable' || iPhone) && (
            <>
              <DropdownMenuSeparator />
              <div className="grid max-w-full gap-1 px-3 py-1.5 text-caption font-bold text-muted-foreground">
                {offline === 'unavailable' && <p data-testid="offline-unavailable">{t('offline.unavailable')}</p>}
                {iPhone && <p>{t('settings.iphone')}</p>}
              </div>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      <Dialog open={diag} onOpenChange={setDiag}>
        <DialogContent size="lg" closeLabel={t('common:dialog.close')} aria-describedby={undefined}>
          <DialogTitle className="sr-only">{t('diag.title')}</DialogTitle>
          <Diagnostics />
        </DialogContent>
      </Dialog>
      {/* the reset's confirmation opens as the menu closes */}
      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('reset.title')}</AlertDialogTitle>
            <AlertDialogDescription>{t('reset.body')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction variant="danger"
              onClick={() => { useProgress.getState().resetAll(); showToast({ text: t('reset.done'), tone: 'success' }); }}>
              {t('reset.confirm')}
            </AlertDialogAction>
            <AlertDialogCancel>{t('reset.cancel')}</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

/** A row of the first list that opens its own menu: a small coloured sign, the name, an arrow. */
function Row({ icon, tone, children }: { icon: ReactNode; tone: string; children: ReactNode }) {
  return (
    <DropdownMenuSubTrigger>
      <span aria-hidden className={cn('grid size-7 shrink-0 place-items-center rounded-lg [&_svg]:size-4! [&_svg]:text-white!', tone)}>{icon}</span>
      {children}
    </DropdownMenuSubTrigger>
  );
}

/** A row's name with a short note under it. */
function Text({ label, note }: { label: string; note?: string }) {
  return (
    <span className="grid gap-0.5">
      <span>{label}</span>
      {note && <span className="text-caption font-semibold text-muted-foreground">{note}</span>}
    </span>
  );
}
