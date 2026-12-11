import { describe, expect, it } from 'vitest';
import { ERROR_CODES } from '@poiana/shared';
import ro from '@poiana/i18n/locales/ro/platform/account.json';
import en from '@poiana/i18n/locales/en/platform/account.json';
import { ApiError } from '@/platform/api/client';
import { failureOf, MESSAGE_OF } from './failure';

/** Doc 13 Phase 19 §12: every error code has a message in both languages. */
describe('error messages', () => {
  it.each(ERROR_CODES)('%s has a message in Romanian and English', (code) => {
    const key = MESSAGE_OF[code];
    expect((ro.errors as Record<string, string>)[key]).toMatch(/\S/);
    expect((en.errors as Record<string, string>)[key]).toMatch(/\S/);
    expect((ro.errors as Record<string, string>)[key]).not.toBe((en.errors as Record<string, string>)[key]);
    expect(failureOf(new ApiError({ type: 'about:blank', title: 't', status: 400, code }))).toBe(key);
  });
});
