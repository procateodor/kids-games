import { useTranslation } from 'react-i18next';
import { Leaf } from 'lucide-react';
import { cn } from '@poiana/ui';

/** The wordmark (D-127): the runbook side nav's filled leaf and „poiana”. */
/** `compact`: on a phone only the leaf shows (the name stays for screen readers), so the bar's controls fit. */
export function Logo({ className, leafClassName, compact = false }: { className?: string; leafClassName?: string; compact?: boolean }) {
  const { t } = useTranslation('common');
  return (
    // baseline-aligned, the leaf centred on the word: beside other text (the bar's links) the words share one baseline
    <span className={cn('inline-flex shrink-0 items-baseline gap-2 text-2xl font-black tracking-tight text-brand-600 dark:text-brand-300', className)}>
      {/* only the blade is filled: filling the stem (an open line) would paint a wedge under it */}
      <Leaf className={cn('size-8 shrink-0 self-center fill-brand-500 [&_path:last-child]:fill-none', leafClassName)} aria-hidden />
      <span className={cn('font-heading', compact && 'max-sm:sr-only')}>{t('app.name')}</span>
    </span>
  );
}
