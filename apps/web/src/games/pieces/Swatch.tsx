import type { ReactNode } from 'react';
import type { LookId } from './looks';

/** A table's small picture on its key in the start panel: its ground and one of the marks strewn on it. */
export const SWATCH: Record<LookId, ReactNode> = {
  paper: <><rect x="3" y="5" width="30" height="26" rx="8" fill="#FFF3D6" /><circle cx="13" cy="15" r="4" fill="#FFB25C" /><path d="M24 14l5 9H19Z" fill="#FF8AC4" /></>,
  meadow: <><rect x="3" y="5" width="30" height="26" rx="8" fill="#D9F5C2" /><path d="M10 26q1-9 4-12q0 8 2 12ZM16 26q2-12 4-14q1 9 2 14ZM22 26q2-8 5-10q-1 7-1 10Z" fill="#58CC02" /></>,
  sea: <><rect x="3" y="5" width="30" height="26" rx="8" fill="#BFE8FC" /><path d="M7 17q6-7 12 0q-6-3-12 0ZM17 26q6-7 12 0q-6-3-12 0Z" fill="#63C9F9" /></>,
  night: <><rect x="3" y="5" width="30" height="26" rx="8" fill="#2A3463" /><path d="M14 10Q14 16 20 16Q14 16 14 22Q14 16 8 16Q14 16 14 10Z" fill="#FFE98A" /><circle cx="25" cy="24" r="2" fill="#FFFFFF" /></>,
};
