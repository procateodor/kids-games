import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Icon } from '@/ui/icons/Icon';
import { SkyCap } from '@/ui/scenery/SkyCap';
import { GATE_TRIES, useGate } from '@/platform/session/gate';
import css from './account.module.css';

const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

/**
 * The adult gate (doc 22 §2): a multiplication an adult does at once and a young child cannot, answered on a keypad (no text field
 * on a surface a child may see, doc 11 B.2). Three wrong answers close it for 30 seconds, said aloud to assistive
 * technology. It says honestly what it is: a speed bump, not an age check. D-102: a calm adult page under a short night
 * cap with a closed garden gate; the keypad is 3 × 4 slab keys (digits, delete, 0, continue), 72 px.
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
      <SkyCap variant="night" className={css.gateCap} decor={<GardenGate />}>
        <div className={css.gateHead}>
          <h1 id="gate-title" className={css.gateTitle}>{t('gate.title')}</h1>
          <p className={css.gateIntro}>{t('gate.intro')}</p>
        </div>
      </SkyCap>
      <div className={css.gateCard}>
        <p className={css.question} data-testid="gate-question" data-a={question.a} data-b={question.b}>{t('gate.question', { a: question.a, b: question.b })}</p>
        <div className={css.answer} role="group" aria-label={t('gate.answer')}>
          <output aria-label={t('gate.answer')} data-testid="gate-answer">{digits || <span className={css.answerEmpty}>{t('gate.empty')}</span>}</output>
        </div>
        <div className={css.keypad} role="group" aria-label={t('gate.keypad')}>
          {DIGITS.map((d) => (
            <button key={d} type="button" className={css.key} disabled={locked} onClick={() => press(d)}>{d}</button>
          ))}
          <button type="button" className={css.key} data-kind="delete" onClick={() => setDigits((v) => v.slice(0, -1))} disabled={locked || !digits}
            aria-label={t('gate.delete')} title={t('gate.delete')}><Icon name="back" size={30} /></button>
          <button type="button" className={css.key} disabled={locked} onClick={() => press('0')}>0</button>
          <button type="button" className={css.key} data-kind="confirm" onClick={submit} disabled={locked || !digits}
            aria-label={t('gate.confirm')} title={t('gate.confirm')}><Icon name="check" size={32} /></button>
        </div>
        {/* Announced once: polite news, or an alert when the gate closes (doc 13 Phase 14 §12). The countdown below is
            visual only, so a screen reader is not interrupted every second. */}
        <p className="visually-hidden" role={message?.alert ? 'alert' : 'status'} data-testid="gate-announcement">{message?.text}</p>
        <p className={css.message} data-tone={locked ? 'error' : message?.tone} aria-hidden="true" data-testid="gate-message">
          {locked ? t('gate.locked', { count: seconds }) : message?.text}
        </p>
      </div>
      <p className={css.note}>{t('gate.honest')}</p>
      <Link className={css.link} to="/jocuri">{t('area.back')}</Link>
    </section>
  );
}

const v = (n: string) => `var(${n})`;

/** A closed wooden garden gate between two posts, at night, on the cap's hills (palette colours inline). Decorative. */
function GardenGate() {
  return (
    <span className={css.gardenGate}>
      <svg viewBox="0 0 200 120" focusable="false">
        <rect x="18" y="16" width="16" height="104" rx="4" fill={v('--wood-800')} />
        <rect x="166" y="16" width="16" height="104" rx="4" fill={v('--wood-800')} />
        <circle cx="26" cy="14" r="9" fill={v('--wood-600')} /><circle cx="174" cy="14" r="9" fill={v('--wood-600')} />
        <g fill={v('--wood-400')} stroke={v('--wood-600')} strokeWidth="2">
          <path d="M38 40 h124 v12 h-124 z" /><path d="M38 92 h124 v12 h-124 z" />
          {[44, 66, 88, 110, 132, 150].map((x) => <path key={x} d={`M${x} 34 l6 -9 6 9 v86 h-12 z`} />)}
        </g>
        <path d="M40 52 L160 92" stroke={v('--wood-600')} strokeWidth="7" strokeLinecap="round" />
        <rect x="150" y="62" width="14" height="16" rx="3.5" fill={v('--stone-500')} />
        <circle cx="157" cy="70" r="2.6" fill={v('--stone-300')} />
      </svg>
    </span>
  );
}
