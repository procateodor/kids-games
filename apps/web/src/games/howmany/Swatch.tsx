import type { ReactNode } from 'react';
import type { LookId } from './looks';

/** A meadow's small picture on its key in the start panel: its ground and one of the things strewn on it. */
export const SWATCH: Record<LookId, ReactNode> = {
  meadow: <><rect x="3" y="5" width="30" height="26" rx="8" fill="#D9F5C2" /><g fill="#FF8AC4"><circle cx="18" cy="12.5" r="3.6" /><circle cx="23.2" cy="16.3" r="3.6" /><circle cx="21.2" cy="22.4" r="3.6" /><circle cx="14.8" cy="22.4" r="3.6" /><circle cx="12.8" cy="16.3" r="3.6" /></g><circle cx="18" cy="18" r="3" fill="#FF9600" /></>,
  pond: <><rect x="3" y="5" width="30" height="26" rx="8" fill="#BFE8FC" /><path d="M18 18 27.5 20.5A10 10 0 1 1 26.8 13.2Z" fill="#6FCF3A" /><circle cx="15.5" cy="17" r="3.2" fill="#FF8AC4" /></>,
  autumn: <><rect x="3" y="5" width="30" height="26" rx="8" fill="#FFE9B0" /><path d="M9 25Q10 11 27 9Q26 26 9 25Z" fill="#FF9600" /><path d="M9 25 22 13" stroke="#C26400" strokeWidth="1.6" strokeLinecap="round" /></>,
  night: <><rect x="3" y="5" width="30" height="26" rx="8" fill="#2A3463" /><circle cx="14" cy="20" r="6" fill="#FFC800" opacity="0.3" /><circle cx="14" cy="20" r="2.6" fill="#FFE98A" /><path d="M25 9Q25 14 30 14Q25 14 25 19Q25 14 20 14Q25 14 25 9Z" fill="#FFFFFF" /></>,
};
