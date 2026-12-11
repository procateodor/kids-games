import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useSettings } from '@/platform/settings/settingsStore';
import { Backdrop } from '@/engine-kit/stage/Backdrop';
import { CharacterRenderer } from '@/engine-kit/characters/CharacterRenderer';
import { Button } from '@/ui/Button';
import { Icon, type IconName } from '@/ui/icons/Icon';
import { LanguageSwitch } from '@/ui/LanguageSwitch';
import css from './Welcome.module.css';

// The platform build has adult accounts, so it does not promise "no accounts"; neither line mentions them before the
// adult gate (doc 13 Phase 14 §13).
const BENEFITS = [
  ['play', 'welcome.benefit1'],
  ['teacher', import.meta.env.VITE_PLATFORM === 'on' ? 'welcome.benefit2Platform' : 'welcome.benefit2'],
  ['offline-ready', 'welcome.benefit3'],
] as const satisfies ReadonlyArray<readonly [IconName, string]>;

/** First visit only: what this is and that it is safe, then out of the way (doc 04 §1). */
export function Welcome() {
  const { t } = useTranslation('shell');
  const navigate = useNavigate();
  const set = useSettings((s) => s.set);
  const enter = () => { set('welcomed', true); navigate('/jocuri', { replace: true }); };
  return (
    <div className={css.page}>
      <Backdrop theme="meadow-morning" />
      <main className={css.card}>
        <div className={css.mascots} aria-hidden="true">
          <CharacterRenderer character="tup" size={220} idle />
          <CharacterRenderer character="martinel" size={220} idle />
        </div>
        <h1 className={css.title}>{t('welcome.title')}</h1>
        <p className={css.lead}>{t('welcome.lead')}</p>
        <ul className={css.benefits}>
          {BENEFITS.map(([icon, key]) => (
            <li key={key}><span className={css.badge}><Icon name={icon} size={40} /></span><span>{t(key)}</span></li>
          ))}
        </ul>
        <LanguageSwitch variant="welcome" />
        <Button size="lg" className={css.enter} autoFocus onClick={enter}>{t('welcome.enter')}</Button>
      </main>
    </div>
  );
}
