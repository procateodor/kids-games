import { loadAccounts } from '@/platform/account/load';
import { Corner } from './Corner';
import { Who } from './Who';

/** The adults' corner of the static site: its pages wait for the back end, which is loaded with them. */
export const corner = async () => { await loadAccounts(); return { Component: Corner }; };
/** Who plays: nothing to wait for. */
export const faces = { Component: Who };
