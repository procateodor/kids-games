import { loadAccounts } from '@/platform/account/load';
import { Corner } from './Corner';

/** The adults' corner of the static site: its pages wait for the back end, which is loaded with them. */
export const corner = async () => { await loadAccounts(); return { Component: Corner }; };
