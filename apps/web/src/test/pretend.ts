import type { Accounts, Answer } from '@/platform/account/types';
import type { WayId } from '@/platform/account/ways';
import type { BackEnd } from '@/platform/account/load';

/**
 * A back end made up for the tests: it has every way in there is or will be, so the screens and the interface are walked
 * whole before a real Google, Apple or phone stands behind them. `calls` lists what the screens asked for.
 */
export function pretend(password: string, over: Partial<Accounts> = {}) {
  const calls: string[] = [];
  let signedIn = false;
  const enter = (): Answer => { signedIn = true; return { step: 'in' }; };
  const back: Accounts = {
    kind: 'server',
    asks: { name: true, consents: true, email: true },
    ways: () => Promise.resolve<WayId[]>(['password', 'link', 'google', 'apple', 'phone']),
    open: () => (signedIn ? { trial: false } : null),
    signUp: ({ address }) => { calls.push('signUp'); return Promise.resolve({ step: 'mail', to: address }); },
    signIn: (f) => { calls.push('signIn'); return Promise.resolve(f.password === password ? enter() : { step: 'no', why: 'credentials' }); },
    begin: (way, to) => {
      calls.push(`begin ${way}${to ? ` ${to}` : ''}`);
      return Promise.resolve<Answer>(way === 'link' ? { step: 'mail', to: to! } : way === 'phone' ? { step: 'code', from: 'phone' } : { step: 'away', url: `https://${way}.example.test/` });
    },
    // `?da`: a new account; `?altul`: one with this address exists; anything else: the provider's page was closed
    back: (search) => { calls.push(`back ${search}`); return Promise.resolve(search === '?da' ? enter() : search === '?altul' ? { step: 'link' } : { step: 'no', why: 'cancelled' }); },
    code: (digits) => { calls.push('code'); return Promise.resolve(digits === '123456' ? enter() : { step: 'no', why: 'code' }); },
    link: (p) => { calls.push('link'); return Promise.resolve(p === password ? enter() : { step: 'no', why: 'credentials' }); },
    renew: (_p, token) => { calls.push(`renew ${token}`); return Promise.resolve(token === 'bun' ? { step: 'in' } : { step: 'no', why: 'stale' }); },
    resend: (to) => { calls.push(`resend ${to}`); return Promise.resolve(); },
    forgot: (to) => { calls.push(`forgot ${to}`); return Promise.resolve({ step: 'mail', to }); },
    signOut: () => { signedIn = false; return Promise.resolve(); },
    ...over,
  };
  return { back: back as BackEnd, calls };
}
