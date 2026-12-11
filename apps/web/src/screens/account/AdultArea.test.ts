import { describe, expect, it } from 'vitest';
import { fromEmail } from './AdultArea';

describe('fromEmail: which e-mail landings skip the adult gate (doc 22 §2.6, doc 21 T21)', () => {
  it('the reset page with its token, and an invitation with its id', () => {
    expect(fromEmail('/cont/parola-noua', '?token=abc123')).toBe(true);
    expect(fromEmail('/cont/invitatie', '?id=01a2')).toBe(true);
  });
  it('nothing without the token or id: an address typed by hand is gated', () => {
    expect(fromEmail('/cont/parola-noua', '')).toBe(false);
    expect(fromEmail('/cont/invitatie', '?id=')).toBe(false);
    expect(fromEmail('/cont', '?verificat=1')).toBe(false);
    expect(fromEmail('/cont', '?link=1')).toBe(false);
    expect(fromEmail('/cont/date', '?token=abc')).toBe(false);
  });
});
