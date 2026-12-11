/** @jsxRuntime automatic */
/** @jsxImportSource react */
import { render, toPlainText } from '@react-email/render';
import type { ReactElement } from 'react';
import { translator, type Locale } from './copy';
import { Action, Layout, Paragraph } from './Layout';

/** Doc 18 §9 (proposal, @poiana/shared GRACE_DAYS): kept here so the e-mails need no other package. */
const GRACE_DAYS = 7;

export type { Locale } from './copy';

/** The messages of Phase 14 (doc 22 §8). Each names the data it needs; the API passes nothing else. */
export type EmailMessage =
  | { template: 'verify'; data: { url: string; hours: number } }
  | { template: 'magic-link'; data: { url: string; minutes: number } }
  | { template: 'reset'; data: { url: string; minutes: number } }
  | { template: 'password-changed'; data: { date: Date | string } }
  | { template: 'invitation'; data: { url: string; school: string; inviter: string; days: number } }
  | { template: 'device-paired'; data: { device: string; className: string; date: Date | string; url: string } }
  // Phase 18 (doc 22 §8): billing. Never a price, a card or an invoice in a message; the provider sends receipts.
  | { template: 'trial-started'; data: { date: Date | string; url: string } }
  | { template: 'trial-ending'; data: { date: Date | string; url: string } }
  | { template: 'payment-failed'; data: { url: string } }
  | { template: 'licence-activated'; data: { school: string; date: Date | string; url: string } }
  | { template: 'licence-expiring'; data: { school: string; date: Date | string; url: string } }
  // Phase 19 (doc 22 §8): privacy requests and the school request's receipt.
  | { template: 'export-ready'; data: { date: Date | string; url: string } }
  | { template: 'deletion-scheduled'; data: { date: Date | string; url: string } }
  | { template: 'deletion-cancelled'; data: { url: string } }
  | { template: 'deletion-completed'; data: Record<string, never> }
  | { template: 'school-request-received'; data: { school: string } };
export type TemplateName = EmailMessage['template'];
export const TEMPLATES: readonly TemplateName[] = [
  'verify', 'magic-link', 'reset', 'password-changed', 'invitation', 'device-paired',
  'trial-started', 'trial-ending', 'payment-failed', 'licence-activated', 'licence-expiring',
  'export-ready', 'deletion-scheduled', 'deletion-cancelled', 'deletion-completed', 'school-request-received',
];

export interface RenderedEmail { subject: string; html: string; text: string }

/**
 * „24 de ore”, „10 minute”, „o oră”: Romanian puts „de” after a number whose last two digits are 00 or 20–99.
 * English: "24 hours", "1 hour".
 */
export function duration(locale: Locale, n: number, unit: 'hour' | 'minute'): string {
  if (locale === 'en') return `${n} ${unit}${n === 1 ? '' : 's'}`;
  const [one, many] = unit === 'hour' ? ['o oră', 'ore'] : ['un minut', 'minute'];
  if (n === 1) return one;
  const tail = n % 100;
  return `${n} ${n >= 20 && (tail === 0 || tail >= 20) ? 'de ' : ''}${many}`;
}

const KEY: Record<TemplateName, string> = {
  verify: 'verify', 'magic-link': 'magicLink', reset: 'reset', 'password-changed': 'passwordChanged', invitation: 'invitation', 'device-paired': 'devicePaired',
  'trial-started': 'trialStarted', 'trial-ending': 'trialEnding', 'payment-failed': 'paymentFailed',
  'licence-activated': 'licenceActivated', 'licence-expiring': 'licenceExpiring',
  'export-ready': 'exportReady', 'deletion-scheduled': 'deletionScheduled', 'deletion-cancelled': 'deletionCancelled',
  'deletion-completed': 'deletionCompleted', 'school-request-received': 'schoolRequestReceived',
};
/** A job's data crosses the queue as JSON, so a date arrives as its ISO string: both are accepted. */
const longDate = (locale: Locale, d: Date | string) =>
  new Intl.DateTimeFormat(locale === 'ro' ? 'ro-RO' : 'en-GB', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Europe/Bucharest' }).format(new Date(d));

/** A day, for the ends of trials and licences: „11 decembrie 2026”. */
const dayDate = (locale: Locale, d: Date | string) =>
  new Intl.DateTimeFormat(locale === 'ro' ? 'ro-RO' : 'en-GB', { dateStyle: 'long', timeZone: 'Europe/Bucharest' }).format(new Date(d));

function element(locale: Locale, m: EmailMessage): { subject: string; el: ReactElement } {
  const t = translator(locale);
  const k = KEY[m.template];
  const frame = (children: ReactElement) => (
    <Layout locale={locale} preview={t(`${k}.preview`)} heading={t(`${k}.heading`)} footer={t('common.footer')} signature={t('common.signature')}>
      <Paragraph>{t('common.greeting')}</Paragraph>
      {children}
    </Layout>
  );
  const link = (expiry: string, url: string) => ({
    subject: t(`${k}.subject`),
    el: frame(<>
      <Paragraph>{t(`${k}.body`)}</Paragraph>
      <Action href={url} label={t(`${k}.action`)} fallback={t('common.linkFallback')} />
      <Paragraph>{expiry}</Paragraph>
    </>),
  });
  switch (m.template) {
    case 'verify':
      return link(t(`${k}.expiry`, { duration: duration(locale, m.data.hours, 'hour') }), m.data.url);
    case 'magic-link':
    case 'reset':
      return link(t(`${k}.expiry`, { duration: duration(locale, m.data.minutes, 'minute') }), m.data.url);
    case 'invitation':
      return {
        subject: t(`${k}.subject`, { school: m.data.school }),
        el: frame(<>
          <Paragraph>{t(`${k}.body`, { inviter: m.data.inviter, school: m.data.school })}</Paragraph>
          <Action href={m.data.url} label={t(`${k}.action`)} fallback={t('common.linkFallback')} />
          <Paragraph>{t(`${k}.expiry`, { days: m.data.days })}</Paragraph>
          <Paragraph>{t(`${k}.notYou`)}</Paragraph>
        </>),
      };
    case 'device-paired':
      return {
        subject: t(`${k}.subject`),
        el: frame(<>
          <Paragraph>{t(`${k}.body`, { device: m.data.device, className: m.data.className, date: longDate(locale, m.data.date) })}</Paragraph>
          <Action href={m.data.url} label={t(`${k}.action`)} fallback={t('common.linkFallback')} />
          <Paragraph>{t(`${k}.notYou`)}</Paragraph>
        </>),
      };
    case 'trial-started':
    case 'trial-ending':
    case 'licence-activated':
    case 'licence-expiring': {
      const values = { date: dayDate(locale, m.data.date), school: 'school' in m.data ? m.data.school : '' };
      return {
        subject: t(`${k}.subject`, values),
        el: frame(<>
          <Paragraph>{t(`${k}.body`, values)}</Paragraph>
          <Action href={m.data.url} label={t(`${k}.action`)} fallback={t('common.linkFallback')} />
        </>),
      };
    }
    case 'payment-failed':
      return {
        subject: t(`${k}.subject`),
        el: frame(<>
          <Paragraph>{t(`${k}.body`, { days: GRACE_DAYS })}</Paragraph>
          <Action href={m.data.url} label={t(`${k}.action`)} fallback={t('common.linkFallback')} />
        </>),
      };
    case 'export-ready':
    case 'deletion-scheduled':
      return {
        subject: t(`${k}.subject`),
        el: frame(<>
          <Paragraph>{t(`${k}.body`, { date: dayDate(locale, m.data.date) })}</Paragraph>
          <Action href={m.data.url} label={t(`${k}.action`)} fallback={t('common.linkFallback')} />
          <Paragraph>{t(`${k}.notYou`)}</Paragraph>
        </>),
      };
    case 'deletion-cancelled':
      return {
        subject: t(`${k}.subject`),
        el: frame(<>
          <Paragraph>{t(`${k}.body`)}</Paragraph>
          <Action href={m.data.url} label={t(`${k}.action`)} fallback={t('common.linkFallback')} />
        </>),
      };
    case 'deletion-completed':
      return { subject: t(`${k}.subject`), el: frame(<Paragraph>{t(`${k}.body`)}</Paragraph>) };
    case 'school-request-received':
      return { subject: t(`${k}.subject`), el: frame(<Paragraph>{t(`${k}.body`, { school: m.data.school })}</Paragraph>) };
    case 'password-changed': {
      const date = longDate(locale, m.data.date);
      return {
        subject: t(`${k}.subject`),
        el: frame(<>
          <Paragraph>{t(`${k}.body`, { date })}</Paragraph>
          <Paragraph>{t(`${k}.notYou`)}</Paragraph>
        </>),
      };
    }
  }
}

/** Renders one message to its subject, HTML and plain text, in the recipient's language. */
export async function renderEmail(locale: Locale, message: EmailMessage): Promise<RenderedEmail> {
  const { subject, el } = element(locale, message);
  const html = await render(el);
  return { subject, html, text: toPlainText(html) };
}
