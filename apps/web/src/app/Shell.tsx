import { Outlet } from 'react-router';
import { AppHeader } from '@/ui/AppHeader';
import { useFullscreenFailedToast } from '@/screens/Play/useFullscreen';
import css from './App.module.css';

/**
 * The in-app frame of every shell route: header (and the phones' bottom bar) and the main region. Loaded lazily with its
 * routes (D-102): the landing never needed it, so it stays out of the first bundle. `data-shell` scopes the children's
 * 56 px target rule (Button.module.css, Chip.module.css).
 */
export function Shell() {
  useFullscreenFailedToast();
  return (
    <div className={css.shell} data-shell="">
      <AppHeader />
      <main id="main" className={css.main}><Outlet /></main>
    </div>
  );
}
