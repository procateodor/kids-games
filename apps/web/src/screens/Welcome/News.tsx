import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useSettings } from '@/platform/settings/settingsStore';
import { Button } from '@/ui/Button';
import { Icon } from '@/ui/icons/Icon';
import css from './News.module.css';

const v = (n: string) => `var(${n})`;

/*
 * „Vești despre jocurile noi” (D-098): between the underground „Gata de joacă?” band and the footer, on the same backdrop
 * and with the same centred heading as „Ce urmează” (classes passed in by the landing): label, title and one line, then
 * the sign-up pill centred under them (its label is visually hidden). After a submit, the thanks line says plainly that
 * sign-up is not open yet and the address was neither sent nor kept. Product owner's decisions: form only, nothing is sent or kept (2026-12-11), and no adult gate in front
 * of it (override of rule 2 / doc 21 §2.6, recorded in D-098). The field and its button share one pill, so they are
 * the same height. Submitting checks the address, clears it and says plainly that sign-up is not open yet. Hidden in
 * classroom mode.
 */
export function News({ head = {} }: { head?: { section?: string; eyebrow?: string; h2?: string; lead?: string } }) {
  const { t } = useTranslation('shell');
  const classroom = useSettings((s) => s.classroomMode);
  const [done, setDone] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const email = useRef<HTMLInputElement>(null);
  const thanks = useRef<HTMLParagraphElement>(null);
  useEffect(() => { if (done) thanks.current?.focus(); }, [done]);
  if (classroom) return null;

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const field = email.current!;
    if (!field.checkValidity()) { setInvalid(true); field.focus(); return; }
    field.value = '';                      // nothing is sent and nothing is kept (product owner's choice, D-098)
    setInvalid(false);
    setDone(true);
  };

  return (
    <section className={css.news} aria-labelledby="news-title">
      <header className={head.section ?? css.head}>
        <p className={head.eyebrow} style={{ '--_tint': v('--violet-100'), '--_ink': v('--violet-700') } as CSSProperties}>{t('welcome.newsEyebrow')}</p>
        <h2 id="news-title" className={head.h2}>{t('welcome.newsTitle')}</h2>
        <p className={head.lead}>{t('welcome.newsLead')}</p>
      </header>
      {!done ? (
        <form className={css.form} noValidate onSubmit={submit}>
          <label className="visually-hidden" htmlFor="news-email">{t('welcome.newsEmail')}</label>
          <div className={css.fieldRow} data-invalid={invalid || undefined}
            style={{ '--_g1': v('--violet-500'), '--_g2': v('--sun-400') } as CSSProperties}>
            <svg className={css.mail} viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
              <rect x="3" y="5.5" width="18" height="13" rx="2.5" fill="none" stroke="currentColor" strokeWidth="2" />
              <path d="M4 7.5 L12 13 L20 7.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <input ref={email} id="news-email" className={css.field} type="email" name="email" autoComplete="email" required maxLength={254}
              placeholder={t('welcome.newsPlaceholder')} aria-invalid={invalid || undefined} aria-describedby={invalid ? 'news-invalid' : undefined} />
            <Button type="submit" size="sm" variant="secondary" iconEnd="next" className={css.submit}>{t('welcome.newsSubmit')}</Button>
          </div>
          {invalid && <p id="news-invalid" className={css.error}>{t('welcome.newsInvalid')}</p>}
        </form>
      ) : (
        <p ref={thanks} tabIndex={-1} className={css.thanks} role="status"><Icon name="check" size={22} />{t('welcome.newsThanks')}</p>
      )}
    </section>
  );
}
