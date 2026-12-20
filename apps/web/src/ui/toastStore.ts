import type { ReactNode } from 'react';
import { create } from 'zustand';

export interface ToastSpec {
  id?: string;
  tone?: 'neutral' | 'info' | 'success' | 'warning';
  text: string;
  /** A quieter second line under the text. */
  detail?: string;
  /** A sign of the notice's own in the leading tile, in place of the tone's (the update's arrows). */
  icon?: ReactNode;
  action?: { label: string; onAction: () => void };
  /** Default 5000; null (always with an action) = until dismissed. */
  durationMs?: number | null;
  /** With an action: a second, quiet key that closes the notice, named with what closing means („Mai târziu”). Without one: the close key's name. */
  dismissLabel?: string;
  onDismiss?(): void;
  /** A friend's head at the start of the pill (D-102); the offline-ready notice brings Țup by default. */
  mascot?: 'tup' | 'martinel';
  /** Shown only on shell screens: toasts raised during Play wait (doc 04 §C.3). */
}
interface ToastState {
  queue: (ToastSpec & { key: number })[];
  show(t: ToastSpec): void;
  dismiss(key: number): void;
  dismissId(id: string): void;
}
let next = 1;
export const useToasts = create<ToastState>()((set) => ({
  queue: [],
  show: (t) => set((s) => (t.id && s.queue.some((q) => q.id === t.id) ? s : { queue: [...s.queue, { ...t, key: next++ }] })),
  dismiss: (key) => set((s) => ({ queue: s.queue.filter((q) => q.key !== key) })),
  dismissId: (id) => set((s) => (s.queue.some((q) => q.id === id) ? { queue: s.queue.filter((q) => q.id !== id) } : s)),
}));
export const showToast = (t: ToastSpec) => useToasts.getState().show(t);
