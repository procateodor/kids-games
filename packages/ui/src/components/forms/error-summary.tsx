import * as React from 'react';
import { CircleAlert } from 'lucide-react';
import { cn } from '../../lib/cn';
import { useComposedRefs } from './utils';

export interface ErrorSummaryItem {
  /** The id of the control to jump to. */
  fieldId: string;
  message: React.ReactNode;
}

export interface ErrorSummaryProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  title: React.ReactNode;
  /** One line per problem; each is a link that focuses its field. */
  errors: ErrorSummaryItem[];
  /** Move focus here when it appears (after a submit), so the list is read at once. */
  focusOnMount?: boolean;
}

/**
 * An error summary (D-125): after a submit with problems, a soft red panel at the top of the form lists each one as a
 * link that jumps to (and focuses) its field. Friendly words, an icon, never colour alone.
 */
export const ErrorSummary = React.forwardRef<HTMLDivElement, ErrorSummaryProps>(function ErrorSummary(
  { title, errors, focusOnMount = false, className, ...props },
  ref,
) {
  const inner = React.useRef<HTMLDivElement | null>(null);
  const refs = useComposedRefs(ref, inner);
  const titleId = React.useId();
  React.useEffect(() => {
    if (focusOnMount) inner.current?.focus();
  }, [focusOnMount]);
  if (errors.length === 0) return null;
  return (
    <div
      ref={refs}
      role="alert"
      tabIndex={-1}
      aria-labelledby={titleId}
      data-slot="error-summary"
      className={cn('grid gap-2 rounded-2xl border-2 border-b-4 border-red-500 bg-danger-soft p-4 text-danger-text outline-none motion-safe:animate-pop focus-visible:outline-3 focus-visible:outline-ring', className)}
      {...props}
    >
      <p id={titleId} className="flex items-center gap-2 text-h3 font-extrabold">
        <CircleAlert aria-hidden className="size-6 shrink-0" strokeWidth={2.75} />
        {title}
      </p>
      <ul className="grid gap-1 pl-8">
        {errors.map((e) => (
          <li key={e.fieldId}>
            <a
              href={`#${e.fieldId}`}
              onClick={(ev) => {
                const el = document.getElementById(e.fieldId);
                if (!el) return;
                ev.preventDefault();
                const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                el.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
                el.focus({ preventScroll: true });
              }}
              className="rounded-sm text-body font-bold underline decoration-2 underline-offset-4 hover:decoration-4"
            >
              {e.message}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
});
