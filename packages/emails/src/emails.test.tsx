import { describe, expect, it } from 'vitest';
import { renderEmail, TEMPLATES, type EmailMessage, type Locale } from './index';

const URL_ = 'https://app.poiana.test/api/auth/verify-email?token=abc123&callbackURL=%2Fcont';
const sample = (template: EmailMessage['template']): EmailMessage => {
  switch (template) {
    case 'verify': return { template, data: { url: URL_, hours: 24 } };
    case 'magic-link': return { template, data: { url: URL_, minutes: 10 } };
    case 'reset': return { template, data: { url: URL_, minutes: 60 } };
    case 'password-changed': return { template, data: { date: new Date('2027-03-01T08:30:00Z') } };
    case 'invitation': return { template, data: { url: URL_, school: 'Școala Gimnazială nr. 1', inviter: 'Ana Pop', days: 7 } };
    case 'device-paired': return { template, data: { url: URL_, device: 'Tabla din 2B', className: 'Clasa a II-a B', date: new Date('2027-03-01T08:30:00Z') } };
    case 'trial-started':
    case 'trial-ending': return { template, data: { url: URL_, date: '2027-03-15T10:00:00.000Z' } };
    case 'payment-failed': return { template, data: { url: URL_ } };
    case 'licence-activated':
    case 'licence-expiring': return { template, data: { url: URL_, school: 'Școala Gimnazială nr. 1', date: new Date('2027-09-01T00:00:00Z') } };
    case 'export-ready':
    case 'deletion-scheduled': return { template, data: { url: URL_, date: '2027-03-15T10:00:00.000Z' } };
    case 'deletion-cancelled': return { template, data: { url: URL_ } };
    case 'deletion-completed': return { template, data: {} };
    case 'school-request-received': return { template, data: { school: 'Școala Gimnazială nr. 1' } };
  }
};

/** Doc 13 Phase 14 §12: every message renders to HTML and text in both languages, with no remote images. */
describe.each<Locale>(['ro', 'en'])('emails in %s', (locale) => {
  it.each(TEMPLATES)('%s renders to HTML and text with no remote resource', async (template) => {
    const m = sample(template);
    const out = await renderEmail(locale, m);
    expect(out.subject.length).toBeGreaterThan(5);
    expect(out.html).toMatch(new RegExp(`<html[^>]*lang="${locale}"`));
    expect(out.html).not.toMatch(/<img|<link[^>]+stylesheet|@import|url\(|<script/i);
    expect(out.html + out.text + out.subject).not.toMatch(/\{\{|undefined|NaN/);
    expect(out.text).toContain('Poiana');
    if ('url' in m.data) {
      expect(out.html).toContain(m.data.url.replace(/&/g, '&amp;'));
      expect(out.text).toContain(m.data.url);
    } else if ('date' in m.data) {
      expect(out.text).toMatch(locale === 'ro' ? /1 martie 2027/ : /1 March 2027/);
    } else if ('school' in m.data) {
      expect(out.text).toContain(m.data.school);
    }
    if (locale === 'ro') expect(out.html + out.subject).not.toMatch(/[şţŞŢ]/);
  });
});

describe('durations', () => {
  it('follow Romanian number agreement', async () => {
    const { duration } = await import('./index');
    expect([1, 2, 10, 19, 20, 24, 60, 100, 101, 120].map((n) => duration('ro', n, 'hour'))).toEqual(
      ['o oră', '2 ore', '10 ore', '19 ore', '20 de ore', '24 de ore', '60 de ore', '100 de ore', '101 ore', '120 de ore']);
    expect(duration('ro', 1, 'minute')).toBe('un minut');
    expect(duration('en', 1, 'hour')).toBe('1 hour');
    expect(duration('en', 60, 'minute')).toBe('60 minutes');
  });
});

describe('dates from the queue', () => {
  it('render the same from a Date and from its JSON string', async () => {
    // A job's data is stored as JSON: the worker receives the ISO string, not a Date (found by the Phase 16 e2e).
    const asDate = sample('device-paired');
    const asJson = JSON.parse(JSON.stringify(asDate)) as EmailMessage;
    expect((await renderEmail('ro', asJson)).text).toBe((await renderEmail('ro', asDate)).text);
    const changed = JSON.parse(JSON.stringify(sample('password-changed'))) as EmailMessage;
    expect((await renderEmail('ro', changed)).text).toContain('2027');
  });
});
