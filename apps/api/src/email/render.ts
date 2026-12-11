import { renderEmail, type EmailMessage, type Locale, type RenderedEmail } from '@poiana/emails';

/**
 * The API renders messages only through `@poiana/emails` (doc 15 §2). A job's data has crossed the queue as JSON, so
 * the dates it carries are strings again; they are revived here before rendering.
 */
export function revive(message: EmailMessage): EmailMessage {
  return message.template === 'password-changed' ? { ...message, data: { date: new Date(message.data.date) } } : message;
}

export const renderMessage = (locale: Locale, message: EmailMessage): Promise<RenderedEmail> => renderEmail(locale, revive(message));
