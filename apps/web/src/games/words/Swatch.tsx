import type { ReactNode } from 'react';
import type { LookId } from './looks';

/** A look's small picture on its key in the start panel: one stone of it. */
export const SWATCH: Record<LookId, ReactNode> = {
  place: <><ellipse cx="18" cy="20" rx="14" ry="13" fill="#B8A98E" /><ellipse cx="18" cy="18" rx="14" ry="13" fill="#EEE8DA" /><circle cx="9" cy="22" r="1.4" fill="#B8A98E" /><circle cx="26" cy="13" r="1.6" fill="#B8A98E" /><path d="M13 24l5-13l5 13M15 20h6" fill="none" stroke="#4A3426" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></>,
  cookie: <><circle cx="18" cy="20" r="14" fill="#B27A3C" /><circle cx="18" cy="18" r="14" fill="#F0CD9C" />{[[8, 13], [27, 11], [29, 22], [9, 25], [19, 7]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="2" fill="#7A4A22" />)}<path d="M13 24l5-13l5 13M15 20h6" fill="none" stroke="#4A3426" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></>,
  button: <><circle cx="18" cy="20" r="14" fill="#5E8DB8" /><circle cx="18" cy="18" r="14" fill="#CCE6FC" /><circle cx="18" cy="18" r="11" fill="none" stroke="#5E8DB8" strokeWidth="1.6" /><path d="M13.5 21l4.5-11l4.5 11M15.5 17.5h5" fill="none" stroke="#4A3426" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" /><circle cx="16" cy="25.5" r="1.2" fill="#3F6C95" /><circle cx="20" cy="25.5" r="1.2" fill="#3F6C95" /></>,
  moon: <><circle cx="18" cy="20" r="14" fill="#C2A766" /><circle cx="18" cy="18" r="14" fill="#FAF0C8" /><circle cx="9" cy="23" r="2.4" fill="#D9C48C" /><circle cx="28" cy="21" r="1.9" fill="#D9C48C" /><circle cx="24" cy="8" r="1.7" fill="#D9C48C" /><path d="M13 24l5-13l5 13M15 20h6" fill="none" stroke="#4A3426" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></>,
};
