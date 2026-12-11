import { describe, expect, it } from 'vitest';
import { createTransport } from 'nodemailer';
import { emailLog } from '../src/db/schema';
import { createMailer, type EmailJob } from '../src/email/send';
import { renderMessage } from '../src/email/render';
import { sendEmailJob } from '../src/jobs/send-email';
import { captureLog, testDb } from './helpers';

const SECRET = 'test-only-secret-test-only-secret-00';
const verify = { template: 'verify' as const, data: { url: 'https://app.example/api/auth/verify-email?token=t', hours: 24 } };

describe('e-mail (doc 16 §8)', () => {
  it('queues a message and logs it without the address; over the hourly cap it is suppressed', async () => {
    const db = await testDb();
    const logs = captureLog();
    const sent: EmailJob[] = [];
    const mailer = createMailer({ db, jobs: { send: async (_q, data) => { sent.push(data as EmailJob); } }, secret: SECRET, hourlyCap: 2, log: logs.log });
    for (let i = 0; i < 3; i++) await mailer.send({ to: 'Ana@Example.test', userId: null, locale: 'ro', message: verify });
    expect(sent).toHaveLength(2);
    const rows = await db.select().from(emailLog);
    expect(rows.map((r) => r.status).sort()).toEqual(['queued', 'queued', 'suppressed']);
    expect(new Set(rows.map((r) => r.recipientHash)).size).toBe(1);                 // case-insensitive, one recipient
    expect(JSON.stringify(rows)).not.toMatch(/example\.test/i);
    expect(logs.text()).not.toMatch(/example\.test/i);
  });

  it('the job renders, sends, records the outcome, and rethrows a failure for the queue to retry', async () => {
    const db = await testDb();
    const logs = captureLog();
    const [row] = await db.insert(emailLog).values({ template: 'verify', locale: 'en', recipientHash: 'h', status: 'queued' }).returning();
    const transport = createTransport({ jsonTransport: true });
    let message: { subject?: string; text?: string; html?: string } = {};
    const capturing = { sendMail: async (m: object) => { message = m; return transport.sendMail(m); } } as unknown as typeof transport;
    await sendEmailJob({ db, transport: capturing, from: 'Poiana <noreply@poiana.test>', log: logs.log })({ logId: row!.id, to: 'ana@example.test', locale: 'en', message: verify });
    expect(message.subject).toBe('Confirm your e-mail address for Poiana');
    expect(message.text).toMatch(/24 hours/);
    expect(message.html).toMatch(/lang="en"/);
    const [after] = await db.select().from(emailLog);
    expect(after).toMatchObject({ status: 'sent' });
    expect(after!.sentAt).toBeInstanceOf(Date);

    const failing = { sendMail: async () => { throw Object.assign(new Error('refused'), { code: 'EENVELOPE' }); } } as unknown as typeof transport;
    const [row2] = await db.insert(emailLog).values({ template: 'verify', locale: 'ro', recipientHash: 'h', status: 'queued' }).returning();
    await expect(sendEmailJob({ db, transport: failing, from: 'x', log: logs.log })({ logId: row2!.id, to: 'ana@example.test', locale: 'ro', message: verify })).rejects.toThrow('refused');
    const failed = (await db.select().from(emailLog)).find((r) => r.id === row2!.id);
    expect(failed).toMatchObject({ status: 'failed', errorCode: 'EENVELOPE' });
    expect(logs.text()).not.toMatch(/example\.test/i);
  });

  it.each(['password-changed', 'device-paired'] as const)('renders %s with a date that crossed the queue as JSON', async (template) => {
    const data = { date: new Date('2027-01-15T10:00:00Z'), device: 'Tabla', className: 'Clasa I', url: 'https://app.poiana.test/cont/dispozitive' };
    const crossed = JSON.parse(JSON.stringify({ template, data })) as Parameters<typeof renderMessage>[1];
    expect((await renderMessage('ro', crossed)).text).toContain('2027');
  });
});
