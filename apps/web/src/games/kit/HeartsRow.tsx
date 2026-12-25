import { motion } from 'motion/react';
import { HeartIcon, cn } from '@poiana/ui';

/**
 * The hearts left after a level lost. A level lost costs one, and nothing said so where it happened: on a phone the bar
 * has no room for them, and the first a child knew was the screen that says there are none. The one just lost fades to
 * grey as the panel settles; `spent` is false after a loss that cost none, a level's first (D-241). The play screen draws it and hands it to the panel (`HeartsLeft`).
 */
export function HeartsRow({ count, max, label, spent = true }: { count: number; max: number; label: string; spent?: boolean }) {
  return (
    <span role="img" aria-label={label} data-hearts={count} className="inline-flex items-center gap-0.5">
      {Array.from({ length: max }, (_, i) => (
        <span key={i} className="relative grid size-5 [&_svg]:size-5">
          <HeartIcon className={cn('col-start-1 row-start-1', i >= count && 'opacity-30 grayscale')} />
          {/* (with less motion asked for, the app's MotionConfig leaves only the fade) */}
          {spent && i === count && (
            <motion.span className="col-start-1 row-start-1" initial={{ opacity: 1, scale: 1 }} animate={{ opacity: 0, scale: [1, 1.35, 0.7] }} transition={{ duration: 0.45, delay: 0.55, ease: 'easeOut' }}>
              <HeartIcon />
            </motion.span>
          )}
        </span>
      ))}
    </span>
  );
}
