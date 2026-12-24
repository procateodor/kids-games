import type { ReactNode } from 'react';
import type { LookId } from './looks';

/** A container's small picture on its key in the start panel. */
export const SWATCH: Record<LookId, ReactNode> = {
  jars: <><rect x="8" y="11" width="20" height="21" rx="6" fill="#B9E6FC" stroke="#63C9F9" strokeWidth="1.6" /><rect x="10" y="7" width="16" height="5" rx="2.5" fill="#FF4B4B" /><rect x="12" y="18" width="12" height="9" rx="2.5" fill="#FFFFFF" /></>,
  baskets: <><path d="M6 13h24l-3 17a3 3 0 0 1-3 2.5H12A3 3 0 0 1 9 30z" fill="#D9A066" /><path d="M7 19h22M8.5 26h19" stroke="#A8702F" strokeWidth="1.4" /><rect x="4.5" y="10" width="27" height="5" rx="2.5" fill="#E9BE8A" stroke="#A8702F" strokeWidth="1.2" /></>,
  crates: <><rect x="6" y="12" width="24" height="20" rx="2.5" fill="#63C9F9" stroke="#1482B8" strokeWidth="1.4" /><path d="M6 19h24M6 26h24" stroke="#1482B8" strokeWidth="1.2" /><rect x="4.5" y="9" width="27" height="5" rx="1.5" fill="#B9E6FC" stroke="#1482B8" strokeWidth="1.2" /></>,
  pots: <><circle cx="6.5" cy="19" r="3" fill="#CD7900" /><circle cx="29.5" cy="19" r="3" fill="#CD7900" /><rect x="6" y="11" width="24" height="21" rx="9" fill="#FFC800" stroke="#CD7900" strokeWidth="1.4" /><rect x="8" y="8" width="20" height="5" rx="2.5" fill="#FFE98A" stroke="#CD7900" strokeWidth="1.2" /></>,
};
