import { useState, type CSSProperties, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useSettings, CLASS_NAME_MAX } from '@/platform/settings/settingsStore';
import { Sheet } from './overlays/Modal';
import { ResetDialog } from './ResetDialog';
import { TextField } from './forms/TextField';
import { Switch } from './Switch';
import { Slider } from './Slider';
import { SegmentedControl } from './SegmentedControl';
import { Button } from './Button';
import { LanguageSwitch } from './LanguageSwitch';
import { ThemeSwitch } from './ThemeSwitch';
import { Icon, type IconName } from './icons/Icon';
import { audio } from '@/platform/audio/AudioManager';
import { setClassroomMode } from '@/platform/settings/classroom';
import { useOfflineStore } from '@/platform/offline/sw-register';
import { Diagnostics } from './Diagnostics';
import { diagnosticsRequested } from '@/platform/perf/perf';
import css from './SettingsSheet.module.css';

/** The icon tiles' semantic tint and ink (inline: one rule fewer per tone in the stylesheet). */
const pair = (bg: string, ink: string) => ({ '--_tint': `var(--${bg})`, '--_ink': `var(--${ink})` }) as CSSProperties;
const TONE: Record<string, CSSProperties | undefined> = {
  success: pair('status-success-bg', 'status-success-text'), brand: pair('selected-bg', 'selected-text'),
  info: pair('status-info-bg', 'status-info-text'), retry: pair('status-retry-bg', 'status-retry-text'),
};

/**
 * One group of the sheet (D-102): paper with a tinted icon tile and a sentence-case heading, then its 56 px rows.
 */
function Group({ id, icon, tone, title, className, children }: { id: string; icon: IconName; tone: string; title: string; className?: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className={className ? `${css.group} ${className}` : css.group}>
      <h3 id={id} className={css.heading}>
        <span className={css.tile} aria-hidden="true" style={TONE[tone]}><Icon name={icon} size={22} /></span>
        {title}
      </h3>
      {children}
    </section>
  );
}

/** All device settings, in five groups (class; language and look; sound; help and motion; about), then the way to the
 * adult area (platform build, never in classroom mode); every change applies and persists at once — no Save button (doc 04 §C.2). */
export default function SettingsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation('shell');
  const s = useSettings();
  const [draft, setDraft] = useState(s.className);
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
          <Group id="set-class" icon="teacher" tone="success" title={t('settings.groupClass')}>
            <Switch label={t('header.classroom')} helper={t('settings.classroomHelper')} checked={s.classroomMode} onChange={setClassroomMode} />
            <TextField label={t('settings.className')} helper={t('settings.classNameHelper')} maxLength={CLASS_NAME_MAX}
              value={draft} onChange={setDraft} onBlur={() => s.set('className', draft.trim() || s.className)} />
          </Group>
          <Group id="set-look" icon="globe" tone="brand" title={t('settings.groupLook')} className={css.look}>
            <LanguageSwitch variant="segmented" />
            <ThemeSwitch helper={t('settings.themeHelper')} />
          </Group>
          <Group id="set-sound" icon="sound-on" tone="info" title={t('settings.groupSound')}>
            <Switch label={t('settings.sound')} helper={t('settings.soundHelp')} checked={!s.muted} onChange={(v) => s.set('muted', !v)} />
            <Slider label={t('settings.sfxVolume')} value={pct(s.sfxVolume)} onChange={(v) => s.set('sfxVolume', v / 100)} onCommit={() => void audio.sample('sfx')} />
            <Switch label={t('settings.voice')} helper={noVoice ? t(s.locale === 'en' ? 'settings.voiceUnavailable' : 'settings.voiceMissing') : t('settings.voiceHelper')}
              checked={s.voiceEnabled && !noVoice} disabled={noVoice} onChange={(v) => s.set('voiceEnabled', v)} />
            <Slider label={t('settings.voiceVolume')} value={pct(s.voiceVolume)} onChange={(v) => s.set('voiceVolume', v / 100)} onCommit={() => void audio.sample('voice')} />
            <Switch label={t('settings.speakDirections')} helper={t('settings.speakDirectionsHelper')} checked={s.speakDirections} onChange={(v) => s.set('speakDirections', v)} />
          </Group>
          <Group id="set-help" icon="hint" tone="retry" title={t('settings.groupHelp')}>
            <SegmentedControl showLabel helper={t('settings.autoHintsHelper')} label={t('settings.autoHints')} value={s.autoHints} onChange={(v) => s.set('autoHints', v)}
              options={[{ value: 'auto', label: t('settings.auto') }, { value: 'on', label: t('settings.on') }, { value: 'off', label: t('settings.off') }]} />
            <SegmentedControl showLabel label={t('settings.speed')} value={s.speed} onChange={(v) => s.set('speed', v)}
              options={[{ value: 'normal', label: t('settings.normal') }, { value: 'slow', label: t('settings.slow') }]} />
            <SegmentedControl showLabel label={t('settings.reducedMotion')} value={s.reducedMotion} onChange={(v) => s.set('reducedMotion', v)}
              options={[{ value: 'system', label: t('settings.system') }, { value: 'on', label: t('settings.yes') }, { value: 'off', label: t('settings.no') }]} />
          </Group>
          {s.activeClassId === 'local' && (
            <Group id="set-progress" icon="trash" tone="neutral" title={t('settings.groupProgress')}>
              <Button variant="destructive" size="md" icon="trash" className={css.start} onClick={() => setConfirm(true)}>{t('settings.reset')}</Button>
            </Group>
          )}
          <Group id="set-about" icon="info" tone="neutral" title={t('settings.groupAbout')}>
            <p className={css.about}>{t('settings.version', { version: __APP_BUILD__.slice(0, 10) })}</p>
            <p className={css.about}>{t(import.meta.env.VITE_PLATFORM === 'on' ? 'settings.privacyPlatform' : 'settings.privacy')}</p>
            {offline === 'ready' && <p className={css.about}>{t('offline.readyWords')}</p>}
            {offline === 'unavailable' && <p className={css.about} data-testid="offline-unavailable">{t('offline.unavailable')}</p>}
            {iPhone && <p className={css.about}>{t('settings.iphone')}</p>}
          </Group>
          {adults && (
            <button type="button" className={css.adults} aria-describedby="set-adults-h" onClick={() => { onClose(); navigate('/cont'); }}>
              <span className={css.tile} aria-hidden="true"><Icon name="lock" size={22} /></span>
              <span className={css.adultsText}>
                <span className={css.adultsLabel}>{t('settings.adultsLabel')}</span>
                <span id="set-adults-h" className={css.about} aria-hidden="true">{t('settings.adultsHelper')}</span>
              </span>
              <Icon name="next" size={22} />
            </button>
          )}
          {diagnosticsRequested() && <Diagnostics />}
        </div>
      </Sheet>
      <ResetDialog open={confirm} onClose={() => setConfirm(false)} />
    </>
  );
}
