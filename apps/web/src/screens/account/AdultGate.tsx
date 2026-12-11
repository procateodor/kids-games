import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Button } from '@/ui/Button';
import { GATE_TRIES, useGate } from '@/platform/session/gate';
import css from './account.module.css';

const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];

/**
 * The adult gate (doc 22 §2): a multiplication an adult does at once and a young child cannot, answered on a keypad (no text field
 * on a surface a child may see, doc 11 B.2). Three wrong answers close it for 30 seconds, said aloud to assistive
 * technology. It says honestly what it is: a speed bump, not an age check.
 */
export function AdultGate() {
  const { t } = useTranslation('account');
  const { question, lockedUntil, answer, unlock } = useGate();
  const [digits, setDigits] = useState('');
  const [message, setMessage] = useState<{ text: string; tone: 'error' | 'info'; alert: boolean } | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const locked = now < lockedUntil;
  const seconds = Math.max(0, Math.ceil((lockedUntil - now) / 1000));

  useEffect(() => {
    if (!lockedUntil) return;
    const id = setInterval(() => {
      const n = Date.now();
      setNow(n);
      if (n >= lockedUntil) { clearInterval(id); unlock(); setMessage({ text: t('gate.unlocked'), tone: 'info', alert: false }); }
    }, 1000);
    return () => clearInterval(id);
  }, [lockedUntil, unlock, t]);

  const submit = useCallback(() => {
    if (!digits || locked) return;
    const result = answer(Number(digits));
    setDigits('');
    if (result === 'wrong') {
      const left = GATE_TRIES - useGate.getState().wrong;
      setMessage({ text: t('gate.wrong', { count: left }), tone: 'error', alert: false });
    } else if (result === 'locked') {
      setNow(Date.now());
      setMessage({ text: t('gate.locked', { count: Math.ceil((useGate.getState().lockedUntil - Date.now()) / 1000) }), tone: 'error', alert: true });
    }
  }, [digits, locked, answer, t]);

  const press = useCallback((d: string) => { if (!locked) setDigits((v) => (v.length < 3 ? v + d : v)); }, [locked]);

  // A keyboard works too: digits, Backspace, Enter.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) { press(e.key); e.preventDefault(); }
      else if (e.key === 'Backspace') { setDigits((v) => v.slice(0, -1)); e.preventDefault(); }
      else if (e.key === 'Enter' && (e.target as HTMLElement | null)?.tagName !== 'BUTTON') { submit(); e.preventDefault(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [press, submit]);

  return (
    <section className={css.gate} aria-labelledby="gate-title" data-testid="adult-gate">
      <h1 id="gate-title" className={css.title}>{t('gate.title')}</h1>
      <p className={css.intro}>{t('gate.intro')}</p>
      <p className={css.question} data-testid="gate-question" data-a={question.a} data-b={question.b}>{t('gate.question', { a: question.a, b: question.b })}</p>
      <div className={css.answer} role="group" aria-label={t('gate.answer')}>
        <output aria-label={t('gate.answer')} data-testid="gate-answer">{digits || <span className={css.answerEmpty}>{t('gate.empty')}</span>}</output>
      </div>
      <div className={css.keypad} role="group" aria-label={t('gate.keypad')}>
        {DIGITS.map((d) => (
          <button key={d} type="button" className={css.key} disabled={locked} onClick={() => press(d)} style={d === '0' ? { gridColumn: 2 } : undefined}>{d}</button>
        ))}
      </div>
      <div className={css.row}>
        <Button variant="secondary" icon="back" onClick={() => setDigits((v) => v.slice(0, -1))} disabled={locked || !digits} aria-label={t('gate.delete')}>{t('gate.delete')}</Button>
        <Button onClick={submit} disabled={locked || !digits}>{t('gate.confirm')}</Button>
      </div>
      {/* Announced once: polite news, or an alert when the gate closes (doc 13 Phase 14 §12). The countdown below is
          visual only, so a screen reader is not interrupted every second. */}
      <p className="visually-hidden" role={message?.alert ? 'alert' : 'status'} data-testid="gate-announcement">{message?.text}</p>
      <p className={css.message} data-tone={locked ? 'error' : message?.tone} aria-hidden="true" data-testid="gate-message">
        {locked ? t('gate.locked', { count: seconds }) : message?.text}
      </p>
      <p className={css.note}>{t('gate.honest')}</p>
      <Link className={css.link} to="/jocuri">{t('area.back')}</Link>
    </section>
  );
}
