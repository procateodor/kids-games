// Row 1 of doc 14 §8.4: every class's teacher signs in once (peak 20 a second).
import { account, shape, signIn } from './lib.js';
export const options = { noCookiesReset: true, scenarios: { signin: shape(20, 'signin') } };
export function signin() { signIn(account()); }
export default signin;
