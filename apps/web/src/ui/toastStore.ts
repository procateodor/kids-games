import { create } from 'zustand';

export interface ToastSpec {
  id?: string;
  tone?: 'neutral' | 'info' | 'success' | 'warning';
  text: string;
  action?: { label: string; onAction: () => void };
  /** Default 5000; null (always with an action) = until dismissed. */
  durationMs?: number | null;
  /** Shown only on shell screens: toasts raised during Play wait (doc 04 §C.3). */
}
interface ToastState {
  queue: (ToastSpec & { key: number })[];
  show(t: ToastSpec): void;
  dismiss(key: number): void;
}
let next = 1;
export const useToasts = create<ToastState>()((set) => ({
  queue: [],
  show: (t) => set((s) => (t.id && s.queue.some((q) => q.id === t.id) ? s : { queue: [...s.queue, { ...t, key: next++ }] })),
  dismiss: (key) => set((s) => ({ queue: s.queue.filter((q) => q.key !== key) })),
}));
export const showToast = (t: ToastSpec) => useToasts.getState().show(t);
