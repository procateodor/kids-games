import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useSettings } from '@/platform/settings/settingsStore';
import { Button } from '@/ui/Button';
import { Icon } from '@/ui/icons/Icon';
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
  const thanks = useRef<HTMLParagraphElement>(null);
  useEffect(() => { if (done) thanks.current?.focus(); }, [done]);
  if (classroom) return null;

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
            label={t('welcome.newsEmail')} labelHidden placeholder={t('welcome.newsPlaceholder')} value={address} onChange={setAddress}
            error={invalid ? t('welcome.newsInvalid') : undefined} startIcon="mail"
            end={<Button type="submit" size="sm" variant="secondary" iconEnd="next" className={css.submit}>{t('welcome.newsSubmit')}</Button>} />
        </form>
      ) : (
        <p ref={thanks} tabIndex={-1} className={css.thanks} role="status"><Icon name="check" size={22} />{t('welcome.newsThanks')}</p>
      )}
    </Section>
  );
}
