import type { CSSProperties } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useSettings } from '@/platform/settings/settingsStore';
import { buttonClass } from '@/ui/Button';
import { Icon } from '@/ui/icons/Icon';
import css from './News.module.css';

/*
 * „Jocurile noi apar direct în poiană” (D-098, D-102): between the underground „Gata de joacă?” band and the footer,
 * on the same backdrop and with the same centred heading as the section above (classes passed in by the landing):
 * label, title, one true line, then a link to the games. There is no sign-up form until sign-up is real: a form that
 * took an address and then said nothing was sent promised what it did not do (D-102 supersedes D-098's form).
 * Hidden in classroom mode.
 */
export function News({ head = {} }: { head?: { section?: string; eyebrow?: string; h2?: string; lead?: string } }) {
  const { t } = useTranslation('shell');
  const classroom = useSettings((s) => s.classroomMode);
  if (classroom) return null;
  return (
    <section className={css.news} aria-labelledby="news-title">
      <header className={head.section ?? css.head}>
        <p className={head.eyebrow} style={{ '--_tint': 'var(--violet-100)', '--_ink': 'var(--violet-700)' } as CSSProperties}>{t('welcome.newsEyebrow')}</p>
        <h2 id="news-title" className={head.h2}>{t('welcome.newsTitle')}</h2>
        <p className={head.lead}>{t('welcome.newsLead')}</p>
      </header>
      <Link to="/jocuri/" className={buttonClass('secondary', 'md')}>{t('welcome.newsLink')}<Icon name="next" size={20} /></Link>
    </section>
  );
}
