import { useCallback, useState, type ComponentType } from 'react';
import { useTranslation } from 'react-i18next';
import { showToast } from './toastStore';

/**
 * A panel whose code comes with the first press of its key: `ask` for it, `coming` while it is on its way (the key stays
 * down: on a slow net the press showed nothing), then `Part`. When it cannot come a notice says so, `ask` answers
 * `false`, and the next press asks again. As a `lazy` part it threw, and the whole page gave way to the error page
 * because its settings could not open.
 */
export function useLate<P>(load: () => Promise<{ default: ComponentType<P> }>) {
  const { t } = useTranslation('shell');
  const [Part, setPart] = useState<ComponentType<P> | null>(null);
  const [coming, setComing] = useState(false);
  const ask = useCallback(async () => {
    setComing(true);
    try {
      const part = (await load()).default;
      setPart(() => part);
      return true;
    } catch {
      showToast({ id: 'late', tone: 'warning', text: t(navigator.onLine === false ? 'error.offline' : 'error.crash') });
      return false;
    } finally {
      setComing(false);
    }
  }, [load, t]);
  return { Part, coming, ask };
}
