import { describe, expect, it } from 'vitest';
import { codeForm, createForm, emailField, passwordField } from './forms';

const issues = (r: { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } }) =>
  Object.fromEntries((r.error?.issues ?? []).map((i) => [i.path.join('.'), i.message]));

describe('adult forms', () => {
  it('asks for both acknowledgements when creating an account', () => {
    const r = createForm.safeParse({ name: 'Ana', email: 'ana@example.test', password: 'o frază lungă', terms: false, privacy: false });
    expect(issues(r)).toEqual({ terms: 'errors.accept', privacy: 'errors.accept' });
    expect(createForm.safeParse({ name: 'Ana', email: 'ana@example.test', password: 'o frază lungă', terms: true, privacy: true }).success).toBe(true);
  });

  it('trims the address and names each problem', () => {
    expect(emailField.parse('  ana@example.test ')).toBe('ana@example.test');
    expect(issues(emailField.safeParse(''))).toEqual({ '': 'errors.required' });
    expect(issues(emailField.safeParse('ana@'))).toEqual({ '': 'errors.email' });
  });

  it('bounds the password at 10 and 128 characters', () => {
    expect(issues(passwordField.safeParse('scurtă'))).toEqual({ '': 'errors.passwordShort' });
    expect(issues(passwordField.safeParse('x'.repeat(129)))).toEqual({ '': 'errors.passwordLong' });
    expect(passwordField.safeParse('x'.repeat(10)).success).toBe(true);
  });

  it('accepts a six-digit code only', () => {
    expect(codeForm.safeParse({ code: ' 123456 ' }).success).toBe(true);
    expect(codeForm.safeParse({ code: '12345a' }).success).toBe(false);
  });
});
