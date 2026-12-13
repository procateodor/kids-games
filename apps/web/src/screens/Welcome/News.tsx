import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useSettings } from '@/platform/settings/settingsStore';
import { Button } from '@/ui/Button';
import { Banner } from '@/ui/Banner';
import { PillField } from '@/ui/forms/PillField';
import { Section } from '@/ui/page/Section';
import css from './News.module.css';

/** The envelope in the pill's disc (the icon set has none): a 20 px glyph drawn with a 2 px line. */
/*
 * „Vești despre jocurile noi” (D-098): after „Ce exersează copiii”, before the footer, on the same backdrop and with
 * the same centred heading (the library's large Section head): label, title and one line, then the sign-up pill centred
 * under them (the library's PillField; its label is visually hidden). Product owner's decisions: form only, nothing
 * is sent or kept (2026-12-11), and no adult gate in front of it (override of rule 2 / doc 21 §2.6, recorded in D-098);
 * restored at the product owner's request after review round 1 had removed it (D-102). The field and its button share
 * one pill, so they are the same height. Submitting checks the address, clears it and says plainly that sign-up is not
 * open yet, so the address was neither sent nor kept. Hidden in classroom mode.
 */
export function News() {
  const { t } = useTranslation('shell');
  const classroom = useSettings((s) => s.classroomMode);
  const [done, setDone] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const [address, setAddress] = useState('');
  const email = useRef<HTMLInputElement>(null);
  const thanks = useRef<HTMLDivElement>(null);
  useEffect(() => { if (done) thanks.current?.focus(); }, [done]);
  if (classroom) return null;
  // an address that looks whole (the browser's own check runs again on submit); until then the button is disabled (D-113)
  const looksValid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(address.trim());

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const field = email.current!;
    // the browser's own e-mail check (the field shows its error through the custom validity, which is left out here)
    const { valueMissing, typeMismatch, tooLong } = field.validity;
    if (valueMissing || typeMismatch || tooLong) { setInvalid(true); field.focus(); return; }
    setAddress('');                        // nothing is sent and nothing is kept (product owner's choice, D-098)
    setInvalid(false);
    setDone(true);
  };

  return (
    <Section className={css.news} titleId="news-title" size="lg" align="center" ink="--violet-700" tint="--violet-100"
      overline={t('welcome.newsEyebrow')} title={t('welcome.newsTitle')} lead={t('welcome.newsLead')}>
      {!done ? (
        <form className={css.form} noValidate onSubmit={submit}>
          <PillField inputRef={email} type="email" name="email" autoComplete="email" isRequired maxLength={254}
            label={t('welcome.newsEmail')} labelHidden placeholder={t('welcome.newsPlaceholder')} value={address}
            onChange={(v) => { setAddress(v); if (invalid && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())) setInvalid(false); }}
            onBlur={() => setInvalid(address.trim() !== '' && !looksValid)} clearLabel={t('welcome.newsClear')}
            error={invalid ? t('welcome.newsInvalid') : undefined} startIcon="mail"
            end={<Button type="submit" size="sm" variant="secondary" iconEnd="next" className={css.submit} disabled={!looksValid}>{t('welcome.newsSubmit')}</Button>} />
        </form>
      ) : (
        // the success Banner (a status); its box takes the focus, so the sentence is read where the form was
        <div ref={thanks} tabIndex={-1} className={css.thanks}><Banner tone="success">{t('welcome.newsThanks')}</Banner></div>
      )}
    </Section>
  );
}
