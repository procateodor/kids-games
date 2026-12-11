import { renderEmail, type EmailMessage, type Locale, type RenderedEmail } from '@poiana/emails';

/**
 * The API renders messages only through `@poiana/emails` (doc 15 §2). A job's data has crossed the queue as JSON, so
 * the dates it carries are ISO strings again; the templates take a date in either form (the special case that revived
 * one template's date missed the Phase 16 `device-paired` message).
 */
export const renderMessage = (locale: Locale, message: EmailMessage): Promise<RenderedEmail> => renderEmail(locale, message);
