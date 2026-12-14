import { useEffect, useRef, type CSSProperties, type ReactElement } from 'react';
import { Toaster, toast, type ToasterProps } from 'sonner';
import './sonner.css';

const LANE = { '--width': 'min(600px, calc(100vw - 32px))' } as CSSProperties;

export interface SonnerToast { key: number; durationMs: number | null; render(): ReactElement }

/**
 * sonner as the toasts' stage (D-117): its stacking, swipe-to-dismiss, hover pause and enter/exit motion. It is loaded
 * with the first toast (ui/Toast), never in the first bundle. The queue stays ours (ui/toastStore): sonner is handed
 * only the front toast, one at a time (doc 12 §A.5), so a queued toast's timer never runs while it waits; it draws our
 * own pill (toast.custom). `onClosed` reports a toast sonner closed by itself (its time ran out, or it was swiped).
 */
export default function SonnerHost({ front, onClosed, placement }: {
  front: SonnerToast | null;
  onClosed(key: number, how: 'auto' | 'swipe'): void;
  placement: Pick<ToasterProps, 'position' | 'offset' | 'mobileOffset'>;
}) {
  const shown = useRef<number | null>(null);
  // toasts this host took away itself (a newer front, a pause, a dismissal from the store): their onDismiss is not the user's
  const ours = useRef(new Set<number>());
  const closed = useRef(onClosed);
  closed.current = onClosed;

  useEffect(() => {
    const prev = shown.current;
    if (prev !== null && prev !== front?.key) {
      ours.current.add(prev);
      toast.dismiss(prev);
      shown.current = null;
    }
    if (!front || shown.current === front.key) return;
    shown.current = front.key;
    const key = front.key;
    toast.custom(() => front.render(), {
      id: key,
      duration: front.durationMs ?? Number.POSITIVE_INFINITY,
      onAutoClose: () => closed.current(key, 'auto'),
      onDismiss: () => { if (!ours.current.delete(key)) closed.current(key, 'swipe'); },
    });
  }, [front]);

  useEffect(() => () => { if (shown.current !== null) toast.dismiss(shown.current); }, []);

  // the lane is as wide as a pill may be (sonner's own width is set inline, so it is replaced here, not in a stylesheet)
  return <Toaster {...placement} visibleToasts={1} gap={12} toastOptions={{ unstyled: true }} style={LANE} />;
}
