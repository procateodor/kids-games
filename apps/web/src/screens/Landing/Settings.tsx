import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Gauge, Lightbulb, Lock, Moon, School, Trash2, Volume2 } from 'lucide-react';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader,
  AlertDialogTitle, Button, SegmentedControl, SegmentedControlItem, Sheet, SheetBody, SheetContent, SheetDescription, SheetHeader, SheetTitle,
  Slider, Switch, cn,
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
import '@/design/ui.css';

/**
 * The device's settings for the library pages (D-128), in the app's own look: a sheet (from the bottom on a phone, the
 * side on a laptop) with one card per group, each named by a coloured icon: the class, the look, the sound, help and
 * motion; then the way to the adult area and the reset, and the version as a footnote. Every change applies and stays
 * at once (no Save key, doc 04 §C.2).
 */
export default function Settings({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation(['shell', 'common']);
  const s = useSettings();
  const [confirm, setConfirm] = useState(false);
  const navigate = useNavigate();
  const offline = useOfflineStore((o) => o.state);
  const noVoice = !audio.hasVoice(s.locale);
  const dark = resolveTheme(s.theme) === 'dark';
  const pct = (v: number) => Math.round(v * 100);
  // the adult area: the platform build only, never in classroom mode (doc 21 T21)
  const adults = import.meta.env.VITE_PLATFORM === 'on' && !s.classroomMode;
  const iPhone = typeof navigator !== 'undefined' && /iPhone/.test(navigator.userAgent);

  return (
    <>
      <Sheet open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
        <SheetContent closeLabel={t('common:dialog.close')} data-testid="settings-sheet">
          <SheetHeader>
            <SheetTitle>{t('settings.title')}</SheetTitle>
            <SheetDescription>{t('settings.overline')}</SheetDescription>
          </SheetHeader>
          <SheetBody className="grid content-start gap-4 pb-2">
            <Group icon={<School />} tone="bg-blue-500" title={t('settings.groupClass')}>
              <Switch label={t('header.classroom')} description={t('settings.classroomHelper')} checked={s.classroomMode} onCheckedChange={setClassroomMode} />
            </Group>
            <Group icon={<Moon />} tone="bg-purple-500" title={t('settings.theme')}>
              <Switch label={t('welcome.themeDark')} description={t('settings.themeHelper')} checked={dark} onCheckedChange={(v) => s.set('theme', v ? 'dark' : 'light')} />
            </Group>
            <Group icon={<Volume2 />} tone="bg-green-500" title={t('settings.groupSound')}>
              <Switch label={t('settings.sound')} description={t('settings.soundHelp')} checked={!s.muted} onCheckedChange={(v) => s.set('muted', !v)} />
              {!s.muted && (
                <Volume label={t('settings.sfxVolume')} value={pct(s.sfxVolume)} onChange={(v) => s.set('sfxVolume', v / 100)} onCommit={() => void audio.sample('sfx')} />
              )}
              <Switch label={t('settings.voice')}
                description={noVoice ? t(s.locale === 'en' ? 'settings.voiceUnavailable' : 'settings.voiceMissing') : t('settings.voiceHelper')}
                checked={s.voiceEnabled && !noVoice} disabled={noVoice} onCheckedChange={(v) => s.set('voiceEnabled', v)} />
              {s.voiceEnabled && !noVoice && (
                <Volume label={t('settings.voiceVolume')} value={pct(s.voiceVolume)} onChange={(v) => s.set('voiceVolume', v / 100)} onCommit={() => void audio.sample('voice')} />
              )}
              <Switch label={t('settings.speakDirections')} description={t('settings.speakDirectionsHelper')} checked={s.speakDirections} onCheckedChange={(v) => s.set('speakDirections', v)} />
            </Group>
            <Group icon={<Lightbulb />} tone="bg-gold-500" title={t('settings.groupHelp')}>
              {/* on keeps the automatic behaviour (on at home, on request in classroom mode); off turns them off */}
              <Switch label={t('settings.autoHints')} description={t('settings.autoHintsHelper')} checked={s.autoHints !== 'off'} onCheckedChange={(v) => s.set('autoHints', v ? 'auto' : 'off')} />
              <Switch label={t('settings.slowMotion')} description={t('settings.slowMotionHelper')} checked={s.speed === 'slow'} onCheckedChange={(v) => s.set('speed', v ? 'slow' : 'normal')} />
              <div className="grid gap-2 py-1.5">
                <p id="set-motion" className="flex items-center gap-2 text-body font-bold text-heading [&_svg]:size-5 [&_svg]:text-muted-foreground"><Gauge aria-hidden />{t('settings.reducedMotion')}</p>
                <SegmentedControl block size="sm" aria-labelledby="set-motion" value={s.reducedMotion} onValueChange={(v) => { if (v) s.set('reducedMotion', v as typeof s.reducedMotion); }}>
                  <SegmentedControlItem value="system">{t('settings.system')}</SegmentedControlItem>
                  <SegmentedControlItem value="on">{t('settings.yes')}</SegmentedControlItem>
                  <SegmentedControlItem value="off">{t('settings.no')}</SegmentedControlItem>
                </SegmentedControl>
              </div>
            </Group>
            {(adults || s.activeClassId === 'local') && (
              <div className="grid gap-3">
                {adults && (
                  <Button variant="quiet" block leading={<Lock aria-hidden />} onClick={() => { onClose(); navigate('/cont'); }}>{t('settings.adultsLabel')}</Button>
                )}
                {s.activeClassId === 'local' && (
                  <Button variant="danger" block leading={<Trash2 aria-hidden />} onClick={() => setConfirm(true)}>{t('settings.reset')}</Button>
                )}
              </div>
            )}
            <footer aria-label={t('settings.groupAbout')} className="grid gap-1 text-center text-caption font-bold text-muted-foreground">
              <p>
                {t('settings.infoVersion')} {__APP_BUILD__.slice(0, 10)}
                {offline === 'ready' && <> · {t('offline.readyWords')}</>}
                {offline === 'unavailable' && <> · <span data-testid="offline-unavailable">{t('offline.unavailable')}</span></>}
              </p>
              {iPhone && <p>{t('settings.iphone')}</p>}
            </footer>
            {diagnosticsRequested() && <Diagnostics />}
          </SheetBody>
          {/* the reset's confirmation, opened from inside the sheet so it stacks above it */}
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
        </SheetContent>
      </Sheet>
    </>
  );
}

/** One group: a card named by a coloured icon tile and a title, its settings under it. */
function Group({ icon, tone, title, children }: { icon: ReactNode; tone: string; title: string; children: ReactNode }) {
  return (
    <section className="slab-border grid gap-1 rounded-2xl bg-card p-4">
      <h3 className="mb-1 flex items-center gap-3 text-h3 font-black text-heading">
        <span aria-hidden className={cn('grid size-9 place-items-center rounded-xl text-white [&_svg]:size-5 [&_svg]:stroke-[2.5]', tone)}>{icon}</span>
        {title}
      </h3>
      {children}
    </section>
  );
}

/** A volume: its name over a slider (0–100 %), a sample played when it is let go. */
function Volume({ label, value, onChange, onCommit }: { label: string; value: number; onChange(v: number): void; onCommit(): void }) {
  return (
    <div className="grid gap-2 py-1.5">
      <p className="text-small font-bold text-muted-foreground">{label}</p>
      <Slider value={[value]} min={0} max={100} step={5} thumbLabels={[label]} formatValue={(v) => `${v}%`}
        onValueChange={([v]) => onChange(v ?? 0)} onValueCommit={onCommit} />
    </div>
  );
}
