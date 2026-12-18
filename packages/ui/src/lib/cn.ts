import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

/** Class names with Tailwind conflicts resolved (shadcn's `cn`), aware of our own type scale and press utilities. */
const merge = extendTailwindMerge<'face'>({
  extend: {
    classGroups: {
      'font-size': [{ text: ['display', 'h1', 'h2', 'h3', 'body', 'small', 'caption', 'button'] }],
      face: [{ face: ['primary', 'secondary', 'danger', 'super', 'gold', 'streak', 'neutral', 'quiet'] }],
    },
  },
});
export function cn(...inputs: ClassValue[]) {
  return merge(clsx(inputs));
}
