import { createHmac } from 'node:crypto';
import { and, count, eq, gt, sql } from 'drizzle-orm';
import { createTransport, type Transporter } from 'nodemailer';
import { renderEmail, type EmailMessage, type Locale } from '@poiana/emails';
import type { Mailer } from '../auth/auth';
import type { Db } from '../db/client';
import { emailLog } from '../db/schema';
import type { Queue } from '../jobs/queue';
import type { Logger } from '../lib/logger';

/** The job's data: everything needed to render and send, and the row to update. */
export interface EmailJob { logId: string; to: string; locale: Locale; message: EmailMessage }

export const recipientHash = (secret: string, address: string) =>
  createHmac('sha256', secret).update(address.trim().toLowerCase()).digest('hex');

/**
 * Doc 16 §8: a message becomes an `email_log` row and a job; over the hourly cap for one address it is logged as
 * `suppressed` and not sent. Requests never wait for SMTP.
 */
export function createMailer(o: { db: Db; jobs: Pick<Queue, 'send'>; secret: string; hourlyCap: number; log: Logger }): Mailer {
  return {
    async send({ to, userId, locale, message }) {
      const hash = recipientHash(o.secret, to);
      const [recent] = await o.db.select({ n: count() }).from(emailLog)
        .where(and(eq(emailLog.recipientHash, hash), gt(emailLog.createdAt, sql`now() - interval '1 hour'`)));
      const over = (recent?.n ?? 0) >= o.hourlyCap;
      const [row] = await o.db.insert(emailLog).values({ template: message.template, locale, userId, recipientHash: hash, status: over ? 'suppressed' : 'queued' }).returning({ id: emailLog.id });
      if (over) { o.log.warn({ template: message.template, logId: row!.id }, 'email.suppressed'); return; }
      await o.jobs.send('email.send', { logId: row!.id, to, locale, message } satisfies EmailJob);
    },
  };
}

/** The SMTP transport of the provider (SMTP_URL); in tests a stream transport. */
export const smtpTransport = (url: string): Transporter => createTransport(url);

/** The `email.send` job: render in the recipient's language, send, record the outcome. A failure is retried by the queue. */
export function sendEmailJob(o: { db: Db; transport: Transporter; from: string; log: Logger }) {
  return async (data: object) => {
    const job = data as EmailJob;
    // Dates arrive from the queue as strings.
    const message = (job.message.template === 'password-changed'
      ? { ...job.message, data: { date: new Date(job.message.data.date) } }
      : job.message) as EmailMessage;
    try {
      const rendered = await renderEmail(job.locale, message);
      const info = await o.transport.sendMail({ from: o.from, to: job.to, subject: rendered.subject, html: rendered.html, text: rendered.text });
      await o.db.update(emailLog).set({ status: 'sent', sentAt: new Date(), providerMessageId: String(info.messageId ?? '') }).where(eq(emailLog.id, job.logId));
      o.log.info({ template: message.template, logId: job.logId }, 'email.sent');
    } catch (err) {
      const code = (err as { code?: string }).code ?? 'send_failed';
      await o.db.update(emailLog).set({ status: 'failed', errorCode: code }).where(eq(emailLog.id, job.logId));
      o.log.warn({ template: message.template, logId: job.logId, code }, 'email.failed');
      throw err;
    }
  };
}
