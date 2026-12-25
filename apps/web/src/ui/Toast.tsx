import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CircleCheck, Info, TriangleAlert, X } from 'lucide-react';
import { Button, cn } from '@poiana/ui';
import { showToast, useToasts, type ToastSpec } from './toastStore';
import type { SonnerToast } from './toast/SonnerHost';
import './Toast.module.css';
import '@/design/ui.css';

/** The notices' stage (fetched soon after the start too, app/router.tsx: a notice about the net has to come up without it). */
export const loadStage = () => import('./toast/SonnerHost');
type Stage = Awaited<ReturnType<typeof loadStage>>['default'];

// A friend's head is drawn only when a notice brings one, so it is not part of the first bundle.
const MascotHead = lazy(() => import('./scenery/MascotHead').then((m) => ({ default: m.MascotHead })));
/** Notices that bring a friend along when the sender names none (D-102). */
const MASCOT: Record<string, ToastSpec['mascot']> = { 'offline-ready': 'tup' };
/** Each tone's sign and the colours of the tile it stands on (full class names, so Tailwind sees them). */
const TONE: Record<NonNullable<ToastSpec['tone']>, { Icon: typeof Info; tile: string }> = {
  neutral: { Icon: Info, tile: 'bg-muted text-muted-foreground' },
  info: { Icon: Info, tile: 'bg-info-soft text-info-text' },
  success: { Icon: CircleCheck, tile: 'bg-success-soft text-success-text' },
  warning: { Icon: TriangleAlert, tile: 'bg-warning-soft text-warning-text' },
};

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

let started = false;
let afterStart: (() => void)[] = [];
/** Does `tell` once a game has been started on this visit (the Play route pauses the host below), or now if one has been. Returns how to call it off. */
export function onceStarted(tell: () => void): () => void {
  if (started) tell();
  else afterStart.push(tell);
  return () => { afterStart = afterStart.filter((f) => f !== tell); };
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

/**
 * Where a notice sits (D-151): at the bottom right corner on a laptop, clear of the bar and of what the page is about;
 * at the top of a phone or a tablet, where the tabs fill the bottom, as a notification comes in there.
 */
function usePlacement(low: boolean) {
  const read = () => typeof matchMedia !== 'undefined' && matchMedia('(min-width: 1024px)').matches;
  const [wide, setWide] = useState(read);
  useEffect(() => {
    const mq = matchMedia('(min-width: 1024px)');
    const update = () => setWide(mq.matches);
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);
  // (one that nobody asked for comes under the bar and the counters, not over them)
  const top = `calc(${low ? 'min(8rem, 25dvh)' : '12px'} + env(safe-area-inset-top))`;
  return wide
    ? { position: 'bottom-right' as const, offset: { bottom: 24, right: 24 }, mobileOffset: { bottom: 24, right: 24 } }
    : { position: 'top-center' as const, offset: { top }, mobileOffset: { top } };
}

/**
 * One visible notice at a time, the rest queued (doc 12 §A.5). Not shown while `paused` (the Play route). sonner is the
 * stage (D-117: stacking, swipe, motion; ui/toast/SonnerHost, loaded with the first notice); the card is the library's
 * (D-151; a dark pill before): a slab with a friend's head or the tone's sign on a tile, the words (a second, quieter
 * line if there is one), and under them the action as a library key with, beside it, a quiet key that closes when the
 * notice names what closing means („Mai târziu”); otherwise a close key in the corner. The keys are 48 px.
 */
export function ToastHost({ paused = false }: { paused?: boolean }) {
  const { t } = useTranslation();
  const toast = useToasts((s) => s.queue[0]);
  const dismiss = useToasts((s) => s.dismiss);
  const [box, setBox] = useState<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!paused) return;
    started = true;
    const due = afterStart;
    afterStart = [];
    due.forEach((tell) => tell());
  }, [paused]);
  const [Stage, setStage] = useState<Stage | null>(null);
  useClearOfFocus(box);
  const placement = usePlacement(toast?.id === 'offline-ready');
  // (when it cannot come the notice stays untold; as a `lazy` part it took the whole page down with it)
  useEffect(() => { if (toast && !Stage) loadStage().then((m) => setStage(() => m.default), () => dismiss(toast.key)); }, [toast, Stage, dismiss]);

  const front: SonnerToast | null = useMemo(() => {
    if (!toast || paused) return null;
    const mascot = toast.mascot ?? (toast.id ? MASCOT[toast.id] : undefined);
    const tone = TONE[toast.tone ?? 'neutral'];
    const close = () => { toast.onDismiss?.(); dismiss(toast.key); };
    // with an action, closing is a key of its own beside it when the notice says what it means; otherwise the corner's ×
    const later = toast.action && toast.dismissLabel;
    return {
      key: toast.key,
      durationMs: toast.action ? null : toast.durationMs === undefined ? 5000 : toast.durationMs,
      render: () => (
        // `data-ui`: sonner draws it under <body>, outside any part built with the library (bg-none: no theme pattern on the
        // card). The one soft shadow in the app (the tokens' lift): the card lies over whatever the page shows there.
        <div ref={setBox} data-ui data-tone={toast.tone ?? 'neutral'} data-testid="toast"
          className="pointer-events-auto grid w-full max-w-[26rem] grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 rounded-2xl slab-border bg-card bg-none p-3 text-start text-foreground shadow-[var(--shadow-lift)] sm:p-4">
          {mascot
            ? <span className="grid size-12 place-items-center rounded-2xl bg-muted"><Suspense fallback={null}><MascotHead who={mascot} size={40} /></Suspense></span>
            : <span aria-hidden className={cn('grid size-12 place-items-center self-start rounded-2xl [&_svg]:size-6', tone.tile)}>{toast.icon ?? <tone.Icon />}</span>}
          <div className={cn('grid min-w-0 gap-0.5', later && 'col-span-2')}>
            <p className="text-body font-extrabold text-heading">{toast.text}</p>
            {toast.detail && <p className="text-small text-muted-foreground">{toast.detail}</p>}
          </div>
          {!later && (
            <Button variant="ghost" size="icon-sm" aria-label={toast.dismissLabel ?? t('toast.dismiss')} className="-mr-1 self-start text-muted-foreground" onClick={close}>
              <X aria-hidden />
            </Button>
          )}
          {/* the keys: across the card on a phone, where two fit side by side only at its full width; under the words from sm.
              On the narrowest phones (320 px) two long words do not fit side by side: they wrap, one key a row (D-176) */}
          {toast.action && (
            <div className="col-span-3 mt-3 flex flex-wrap gap-2 max-sm:[&>*]:flex-[1_1_auto] sm:col-span-2 sm:col-start-2">
              <Button onClick={() => { toast.action!.onAction(); dismiss(toast.key); }}>{toast.action.label}</Button>
              {later && <Button variant="ghost" onClick={close}>{toast.dismissLabel}</Button>}
            </div>
          )}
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

  return Stage && <Stage front={front} onClosed={onClosed} placement={placement} />;
}
