import { vi } from 'vitest';

/** A password made for this run only: none is ever written in the code. */
export const madeUp = (): string => Array.from(crypto.getRandomValues(new Uint8Array(18)), (n) => 'abcdefghjkmnpqrstuvwxyzăîșțâ'[n % 28]).join('');

/** The slow calculation done in one round, so a test may ask for it hundreds of times. The number asked for is still told. */
export function quickLocks() {
  const real = crypto.subtle.deriveBits.bind(crypto.subtle);
  const asked: number[] = [];
  vi.spyOn(crypto.subtle, 'deriveBits').mockImplementation(((how: Pbkdf2Params, key: CryptoKey, bits: number) => {
    asked.push(how.iterations);
    return real({ ...how, iterations: 1 }, key, bits);
  }) as typeof crypto.subtle.deriveBits);
  return asked;
}
