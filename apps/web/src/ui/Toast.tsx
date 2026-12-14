import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { showToast, useToasts, type ToastSpec } from './toastStore';
import { Button } from './Button';
import { Icon, type IconName } from './icons/Icon';
import type { SonnerToast } from './toast/SonnerHost';
import css from './Toast.module.css';

const SonnerHost = lazy(() => import('./toast/SonnerHost'));

// A friend's head is drawn only when a notice brings one, so it is not part of the first bundle.
const MascotHead = lazy(() => import('./scenery/MascotHead').then((m) => ({ default: m.MascotHead })));
/** Notices that bring a friend along when the sender names none (D-102). */
const MASCOT: Record<string, ToastSpec['mascot']> = { 'offline-ready': 'tup' };
const TONE_ICON: Record<string, IconName> = { success: 'check', info: 'info', warning: 'warning' };

/*
 * Quiet moments (R3 mobile): a screen can ask for background notices to wait, the ones nobody asked for (the first
 * „Poiana merge acum și fără internet”). The landing's hero does so while it fills the screen, so on a first visit the
 * notice does not cover the friends at the bottom of a phone; it shows once the hero is scrolled past or the landing is
 * left. A notice that answers what the user just did goes through `showToast` and never waits.
 */
let quiet = 0;
let waiting: ToastSpec[] = [];

/** While `on`, notices sent with `showNotice` wait. */
export function useQuietNotices(on: boolean) {
  useEffect(() => {
    if (!on) return;
    quiet++;
    return () => {
      if (--quiet > 0) return;
      const due = waiting;
      waiting = [];
      due.forEach(showToast);
    };
  }, [on]);
}

/** Shows a background notice now, or as soon as no screen asks for quiet. */
export function showNotice(t: ToastSpec) {
  if (quiet > 0) waiting.push(t);
  else showToast(t);
}

/**
 * While a toast is on screen, the page keeps the band it covers free for focus (WCAG 2.4.11, R4 QA S6): the root's
 * scroll padding grows by the toast's height (at the bottom, or at the top where the shell shows toasts under the
 * header), so a control reached with Tab scrolls into view clear of it, and a control that already has focus under the
 * toast when it appears is scrolled clear of it.
 */
function useClearOfFocus(box: HTMLElement | null) {
  useLayoutEffect(() => {
    if (!box) return;
    const root = document.documentElement;
    // (measured on the live region, which does not move: the toast itself slides in)
    const r = (box.parentElement ?? box).getBoundingClientRect();
    const top = r.top + r.height / 2 < window.innerHeight / 2;
    const side = top ? 'scrollPaddingTop' : 'scrollPaddingBottom';
    const before = root.style[side];
    const band = top ? Math.ceil(r.bottom) + 12 : Math.ceil(window.innerHeight - r.top) + 12;
    root.style[side] = `${band}px`;
    const focused = document.activeElement;
    if (focused instanceof HTMLElement && focused !== document.body && !box.contains(focused)) {
      const f = focused.getBoundingClientRect();
      if (f.bottom > r.top && f.top < r.bottom) focused.scrollIntoView({ block: 'nearest' });
    }
    return () => { root.style[side] = before; };
  }, [box]);
}

/** Where the toasts sit (D-102): above the phones' bottom bar, at the top centre under the header on larger shells. */
function usePlacement() {
  const read = () => ({
    tabbar: typeof document !== 'undefined' && 'tabbar' in document.documentElement.dataset,
    wide: typeof matchMedia !== 'undefined' && matchMedia('(min-width: 600px)').matches,
  });
  const [p, setP] = useState(read);
  useEffect(() => {
    const update = () => setP((o) => { const n = read(); return n.tabbar === o.tabbar && n.wide === o.wide ? o : n; });
    const mo = new MutationObserver(update);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-tabbar'] });
    const mq = matchMedia('(min-width: 600px)');
    mq.addEventListener('change', update);
    return () => { mo.disconnect(); mq.removeEventListener('change', update); };
  }, []);
  const bottom = `calc(${p.tabbar ? 76 : 24}px + env(safe-area-inset-bottom))`;
  return p.tabbar && p.wide
    ? { position: 'top-center' as const, offset: { top: 'var(--space-3)' }, mobileOffset: { top: 'var(--space-3)' } }
    : { position: 'bottom-center' as const, offset: { bottom }, mobileOffset: { bottom } };
}

/**
 * One visible toast at a time, the rest queued (doc 12 §A.5). Not shown while `paused` (the Play route). sonner is the
 * stage (D-117: stacking, swipe, motion; ui/toast/SonnerHost, loaded with the first toast); the pill is ours: inverted
 * (D-102) with a friend's head or a tone icon. In the shell it sits clear of the phones' bottom bar and, on larger
 * screens, at the top centre under the header. Toasts show on children's screens: the action (a paper button, D-105)
 * and the close button are at least the tap size.
 */
export function ToastHost({ paused = false }: { paused?: boolean }) {
  const { t } = useTranslation();
  const toast = useToasts((s) => s.queue[0]);
  const dismiss = useToasts((s) => s.dismiss);
  const [box, setBox] = useState<HTMLDivElement | null>(null);
  const [loaded, setLoaded] = useState(false);
  useClearOfFocus(box);
  const placement = usePlacement();
  useEffect(() => { if (toast) setLoaded(true); }, [toast]);

  const front: SonnerToast | null = useMemo(() => {
    if (!toast || paused) return null;
    const mascot = toast.mascot ?? (toast.id ? MASCOT[toast.id] : undefined);
    const toneIcon = toast.tone ? TONE_ICON[toast.tone] : undefined;
    return {
      key: toast.key,
      durationMs: toast.action ? null : toast.durationMs === undefined ? 5000 : toast.durationMs,
      render: () => (
        <div ref={setBox} className={css.toast} data-tone={toast.tone ?? 'neutral'} data-lead={mascot || toneIcon ? '' : undefined} data-testid="toast">
          {mascot ? <span className={css.mascot}><Suspense fallback={null}><MascotHead who={mascot} size={40} /></Suspense></span>
            : toneIcon && <span className={css.icon} aria-hidden="true"><Icon name={toneIcon} size={18} /></span>}
          <span className={css.text}>{toast.text}</span>
          {toast.action && (
            <Button size="md" variant="secondary" className={css.action} onClick={() => { toast.action!.onAction(); dismiss(toast.key); }}>{toast.action.label}</Button>
          )}
          <button type="button" className={css.close} aria-label={toast.dismissLabel ?? t('toast.dismiss')} onClick={() => { toast.onDismiss?.(); dismiss(toast.key); }}>
            <Icon name="close" size={20} />
          </button>
        </div>
      ),
    };
  }, [toast, paused, dismiss, t]);

  useEffect(() => { if (!front) setBox(null); }, [front]);
  const onClosed = (key: number, how: 'auto' | 'swipe') => {
    const spec = useToasts.getState().queue.find((q) => q.key === key);
    if (how === 'swipe') spec?.onDismiss?.();
    dismiss(key);
  };

  return loaded ? <Suspense fallback={null}><SonnerHost front={front} onClosed={onClosed} placement={placement} /></Suspense> : null;
}
