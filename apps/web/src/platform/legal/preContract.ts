import type { Locale } from '@poiana/shared';

/**
 * The pre-contract information shown before the button that leaves for checkout (doc 22 §3). Its text is supplied by
 * the lawyer (doc 18 §10) and is not written here: while it is null, the slot is empty and the `checkout` switch stays
 * off (DECISIONS.md D-089).
 */
export const PRE_CONTRACT: Readonly<Record<Locale, string | null>> = { ro: null, en: null };
