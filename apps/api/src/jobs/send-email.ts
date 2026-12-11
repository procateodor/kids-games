import { eq } from 'drizzle-orm';
import type { Transporter } from 'nodemailer';
import type { Db } from '../db/client';
import { emailLog } from '../db/schema';
import { renderMessage } from '../email/render';
import type { EmailJob } from '../email/send';
import type { Logger } from '../lib/logger';

/**
 * The `email.send` job (doc 16 §8): render in the recipient's language, send, record the outcome on the `email_log`
 * row. A failure is recorded and rethrown, so the queue retries it with backoff. The address is never logged.
 */
export function sendEmailJob(o: { db: Db; transport: Transporter; from: string; log: Logger }) {
  return async (data: object) => {
    const job = data as EmailJob;
    const template = job.message.template;
    try {
      const rendered = await renderMessage(job.locale, job.message);
      const info = await o.transport.sendMail({ from: o.from, to: job.to, subject: rendered.subject, html: rendered.html, text: rendered.text });
      await o.db.update(emailLog).set({ status: 'sent', sentAt: new Date(), providerMessageId: String(info.messageId ?? '') }).where(eq(emailLog.id, job.logId));
      o.log.info({ template, logId: job.logId }, 'email.sent');
    } catch (err) {
      const code = (err as { code?: string }).code ?? 'send_failed';
      await o.db.update(emailLog).set({ status: 'failed', errorCode: code }).where(eq(emailLog.id, job.logId));
      o.log.warn({ template, logId: job.logId, code }, 'email.failed');
      throw err;
    }
  };
}
