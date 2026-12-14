import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useSettings } from '@/platform/settings/settingsStore';
import { Sheet } from './overlays/Drawer';
import { ResetDialog } from './ResetDialog';
import { Switch } from './Switch';
import { Slider } from './Slider';
import { ChoiceGrid } from './ChoiceGrid';
import { Button } from './Button';
import { LanguageSwitch } from './LanguageSwitch';
import { ThemeSwitch } from './ThemeSwitch';
import { SettingsSection } from './SettingsSection';
import { audio } from '@/platform/audio/AudioManager';
import { setClassroomMode } from '@/platform/settings/classroom';
import { useOfflineStore } from '@/platform/offline/sw-register';
import { Diagnostics } from './Diagnostics';
import { diagnosticsRequested } from '@/platform/perf/perf';
import css from './SettingsSheet.module.css';

/** The device settings (D-111): sound, hints and motion, each its own short group, then the actions as full-width
 * buttons (the way to the adult area, the red reset) and About as a footnote. „Mod clasă” (phones) and the language
 * and look (under 1100 px) appear only where the header has no room for them. Every change applies and persists at
 * once — no Save button (doc 04 §C.2). */
export default function SettingsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation('shell');
  const s = useSettings();
  const [confirm, setConfirm] = useState(false);
  const iPhone = typeof navigator !== 'undefined' && /iPhone/.test(navigator.userAgent);
  const pct = (v: number) => Math.round(v * 100);
  const offline = useOfflineStore((o) => o.state);
  // Doc 09 §3.8: English text released before English audio. The same holds for Romanian while its files are not
  // generated (D-030, D-064): the switch is disabled and says so, instead of promising instructions read aloud.
  const noVoice = !audio.hasVoice(s.locale);
  const navigate = useNavigate();
  // „Pentru adulți” (doc 04 §C.2): the way to the adult gate; platform build only, never in classroom mode (doc 21 T21).
  const adults = import.meta.env.VITE_PLATFORM === 'on' && !s.classroomMode;

  return (
    <>
      <Sheet open={open} onClose={onClose} title={t('settings.title')} overline={t('settings.overline')}>
        <div className={css.groups}>
          {/* Only where the header has no room for them (D-111): „Mod clasă” on phones, the language and the look
              under 1100 px; wider, the header holds them and Settings does not repeat them. */}
          <SettingsSection id="set-class" icon="teacher" title={t('settings.groupClass')} className={css.phoneOnly}>
            <Switch label={t('header.classroom')} helper={t('settings.classroomHelper')} checked={s.classroomMode} onChange={setClassroomMode} />
          </SettingsSection>
          <SettingsSection id="set-language" icon="globe" title={t('settings.language')} className={css.narrowOnly}>
            <LanguageSwitch variant="segmented" labelHidden />
          </SettingsSection>
          <SettingsSection id="set-look" icon="auto" title={t('settings.theme')} className={css.narrowOnly}>
            <ThemeSwitch labelHidden />
          </SettingsSection>
          <SettingsSection id="set-sound" icon="sound-on" title={t('settings.groupSound')}>
            <Switch label={t('settings.sound')} helper={t('settings.soundHelp')} checked={!s.muted} onChange={(v) => s.set('muted', !v)} />
            {/* a volume only where its sound plays */}
            {!s.muted && <Slider label={t('settings.sfxVolume')} iconStart="sound-off" iconEnd="sound-on" format={(v) => `${v}%`} value={pct(s.sfxVolume)} onChange={(v) => s.set('sfxVolume', v / 100)} onCommit={() => void audio.sample('sfx')} />}
            <Switch label={t('settings.voice')} helper={noVoice ? t(s.locale === 'en' ? 'settings.voiceUnavailable' : 'settings.voiceMissing') : t('settings.voiceHelper')}
              checked={s.voiceEnabled && !noVoice} disabled={noVoice} onChange={(v) => s.set('voiceEnabled', v)} />
            {s.voiceEnabled && !noVoice && (
              <Slider label={t('settings.voiceVolume')} iconStart="sound-off" iconEnd="voice" format={(v) => `${v}%`} value={pct(s.voiceVolume)} onChange={(v) => s.set('voiceVolume', v / 100)} onCommit={() => void audio.sample('voice')} />
            )}
            <Switch label={t('settings.speakDirections')} helper={t('settings.speakDirectionsHelper')} checked={s.speakDirections} onChange={(v) => s.set('speakDirections', v)} />
          </SettingsSection>
          <SettingsSection id="set-hints" icon="hint" title={t('settings.groupHints')}>
            {/* on keeps the automatic behaviour (on at home, on request in classroom mode); off turns them off */}
            <Switch label={t('settings.autoHints')} helper={t('settings.autoHintsHelper')} checked={s.autoHints !== 'off'} onChange={(v) => s.set('autoHints', v ? 'auto' : 'off')} />
          </SettingsSection>
          <SettingsSection id="set-speed" icon="play" title={t('settings.speed')}>
            <Switch label={t('settings.slowMotion')} helper={t('settings.slowMotionHelper')} checked={s.speed === 'slow'} onChange={(v) => s.set('speed', v ? 'slow' : 'normal')} />
          </SettingsSection>
          <SettingsSection id="set-motion" icon="pause" title={t('settings.reducedMotion')}>
            <ChoiceGrid indicator={false} columns={1} showLabel={false} label={t('settings.reducedMotion')} value={s.reducedMotion} onChange={(v) => s.set('reducedMotion', v)}
              options={[{ value: 'system', label: t('settings.system') }, { value: 'on', label: t('settings.yes') }, { value: 'off', label: t('settings.no') }]} />
          </SettingsSection>
          {/* The actions, last and apart: the same full-width buttons, the icon before the words; the way to the adult
              area (platform build, never in classroom mode) and, on this device's own class, the red reset. */}
          {(adults || s.activeClassId === 'local') && (
            <div className={css.actions}>
              {adults && (
                <Button variant="quiet" fullWidth icon="lock" iconEnd="next" aria-describedby="set-adults-h" onClick={() => { onClose(); navigate('/cont'); }}>
                  {t('settings.adultsLabel')}
                </Button>
              )}
              {adults && <p id="set-adults-h" className={css.hint}>{t('settings.adultsHelper')}</p>}
              {s.activeClassId === 'local' && (
                <Button variant="destructive" fullWidth icon="trash" onClick={() => setConfirm(true)}>{t('settings.reset')}</Button>
              )}
            </div>
          )}
          {/* About, as a quiet footnote under everything (D-111, D-112): the version and whether it works offline. */}
          <footer className={css.about} aria-label={t('settings.groupAbout')}>
            <p>
              {t('settings.infoVersion')} {__APP_BUILD__.slice(0, 10)}
              {offline === 'ready' && <> · {t('offline.readyWords')}</>}
              {offline === 'unavailable' && <> · <span data-testid="offline-unavailable">{t('offline.unavailable')}</span></>}
            </p>
            {iPhone && <p>{t('settings.iphone')}</p>}
          </footer>
          {diagnosticsRequested() && <Diagnostics />}
        </div>
      </Sheet>
      <ResetDialog open={confirm} onClose={() => setConfirm(false)} />
    </>
  );
}
