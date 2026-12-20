import { useEffect, useRef, type CSSProperties, type ReactElement } from 'react';
import { Toaster, toast, type ToasterProps } from 'sonner';
import './sonner.css';

const LANE = { '--width': 'min(26rem, calc(100vw - 24px))' } as CSSProperties;

let showing = 0;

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
  // what sonner is showing: our queue key, and the id sonner knows this showing by. A notice shown again (React's strict
  // mode in development runs every effect twice) gets a new id, so sonner never mixes it up with the one it is taking away.
  const shown = useRef<{ key: number; id: string } | null>(null);
  // showings this host took away itself (a newer front, a pause, a dismissal from the store): their onDismiss is not the user's
  const ours = useRef(new Set<string>());
  const closed = useRef(onClosed);
  closed.current = onClosed;
  const take = () => {
    const s = shown.current;
    if (!s) return;
    ours.current.add(s.id);
    toast.dismiss(s.id);
    shown.current = null;
  };

  useEffect(() => {
    if (shown.current && shown.current.key !== front?.key) take();
    if (!front || shown.current) return;
    const key = front.key;
    const id = `${key}.${++showing}`;
    shown.current = { key, id };
    toast.custom(() => front.render(), {
      id,
      duration: front.durationMs ?? Number.POSITIVE_INFINITY,
      onAutoClose: () => closed.current(key, 'auto'),
      onDismiss: () => { if (!ours.current.delete(id)) closed.current(key, 'swipe'); },
    });
  }, [front]);

  useEffect(() => take, []);

  // the lane is as wide as a pill may be (sonner's own width is set inline, so it is replaced here, not in a stylesheet)
  return <Toaster {...placement} visibleToasts={1} gap={12} toastOptions={{ unstyled: true }} style={LANE} />;
}
