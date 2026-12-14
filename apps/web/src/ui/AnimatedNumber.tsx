import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useSettings } from '@/platform/settings/settingsStore';
import { useReducedMotionSetting } from '@/platform/settings/useReducedMotionSetting';
import { useLocale } from '@/platform/i18n/useLocale';
import css from './AnimatedNumber.module.css';

// NumberFlow (D-117) comes in a chunk of its own, only where it can animate.
const NumberFlow = lazy(() => import('@number-flow/react'));

/**
 * Where NumberFlow can draw: its digits roll with CSS `mod()`, and its styles go into the shadow root as a constructed
 * stylesheet (build/noInjectedStyles: NumberFlow's own <style> would be refused by the Content-Security-Policy). Safari before 16.4 and
 * Chrome before 125 (our floor is Chrome 109, Safari 15.6) show the plain number.
 */
const canFlow = () => typeof IntersectionObserver !== 'undefined' && typeof CSS !== 'undefined' && CSS.supports('line-height', 'mod(1,1)')
  && typeof Document !== 'undefined' && 'adoptedStyleSheets' in Document.prototype && typeof CSSStyleSheet !== 'undefined' && 'replaceSync' in CSSStyleSheet.prototype;

/**
 * A number that rolls to its new value when it changes (D-117): a game's „7/11”, the library's counts as filters
 * change. It starts as the plain number, the same width, so nothing shifts; NumberFlow takes over once the number is on
 * screen, only where it can animate and never under reduced motion. The number is always plain text for screen
 * readers and live regions; NumberFlow's rolling digits are hidden from them.
 */
export function AnimatedNumber({ value, className }: { value: number; className?: string }) {
  const { locale } = useLocale();
  const reduced = useReducedMotionSetting(useSettings((s) => s.reducedMotion));
  const ref = useRef<HTMLSpanElement>(null);
  const [seen, setSeen] = useState(false);
  const flow = !reduced && canFlow();
  useEffect(() => {
    if (!flow || seen || !ref.current) return;
    const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { setSeen(true); io.disconnect(); } });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [flow, seen]);
  const text = value.toLocaleString(locale);
  const plain = <span ref={ref} className={className}>{text}</span>;
  if (!flow || !seen) return plain;
  // The rolling digits are drawn for the eye only; the number itself is plain text beside them, so a screen reader,
  // a live region and the page's text read exactly the number (NumberFlow's digits sit in its shadow root).
  return (
    <span className={className}>
      <span className="visually-hidden">{text}</span>
      <Suspense fallback={<span aria-hidden="true">{text}</span>}>
        <NumberFlow value={value} locales={locale} className={css.flow} willChange={false} aria-hidden="true" />
      </Suspense>
    </span>
  );
}
