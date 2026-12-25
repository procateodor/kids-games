import { useEffect, useLayoutEffect, useState } from 'react';
import { useNavigation } from 'react-router';
import { useTranslation } from 'react-i18next';

/** Pages that come sooner than this show no bar. */
const WAIT_MS = 150;
/** The bar's own way out (global.css). */
const FADE_MS = 240;
/** What was pressed last, and when: the key a page is on its way from. */
let last: { key: HTMLElement; at: number } | null = null;

/**
 * On the way to a page whose code is still coming. On a slow net the old page stood for seconds as if nothing had been
 * pressed, and a child pressed again. The pressed key stays down until the page is there, and past a moment a bar in
 * the brand's colour runs along the top of the screen: fast, then slower and slower, never full.
 */
export function Crossing() {
  const { t } = useTranslation('shell');
  const going = useNavigation().state !== 'idle';
  const [bar, setBar] = useState<'on' | 'done' | null>(null);
  useEffect(() => {
    const note = (e: Event) => {
      const key = e.target instanceof Element ? e.target.closest<HTMLElement>('a, button') : null;
      last = key && { key, at: performance.now() };
    };
    window.addEventListener('click', note, true);
    return () => window.removeEventListener('click', note, true);
  }, []);
  useLayoutEffect(() => {
    if (!going || !last || performance.now() - last.at > 500) return;
    const { key } = last;
    key.dataset.pressed = 'true';
    return () => { delete key.dataset.pressed; };
  }, [going]);
  useEffect(() => {
    if (going) {
      const id = setTimeout(() => setBar('on'), WAIT_MS);
      return () => clearTimeout(id);
    }
    setBar((b) => b && 'done');
    const id = setTimeout(() => setBar(null), FADE_MS);
    return () => clearTimeout(id);
  }, [going]);
  return bar && <div role="status" className="crossing" data-done={bar === 'done' || undefined}><i /><span className="visually-hidden">{t('boot.loading')}</span></div>;
}
