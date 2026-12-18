import { CircleAlert, CircleCheck, Info, TriangleAlert, type LucideIcon } from 'lucide-react';

/** The four feedback tones shared by Alert and toasts: their icon (colour is never the only signal) and paints. */
export type FeedbackTone = 'info' | 'success' | 'warning' | 'danger';

export const toneIcon: Record<FeedbackTone, LucideIcon> = {
  info: Info,
  success: CircleCheck,
  warning: TriangleAlert,
  danger: CircleAlert,
};

/** A solid disc behind the tone's icon (toasts). */
export const toneDisc: Record<FeedbackTone, string> = {
  info: 'bg-blue-500 text-white',
  success: 'bg-green-500 text-white',
  warning: 'bg-gold-500 text-gold-800',
  danger: 'bg-red-500 text-white',
};
