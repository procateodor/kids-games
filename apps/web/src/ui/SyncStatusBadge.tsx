import { useTranslation } from 'react-i18next';
import type { SyncState } from '@/platform/sync/status';
import { useSyncStatus } from '@/platform/sync/status';
import { Icon, type IconName } from './icons/Icon';
import css from './SyncStatusBadge.module.css';

const ICON: Record<SyncState, IconName> = { synced: 'check', waiting: 'restart', unreachable: 'warning' };

/** The sync state of a synced class, one of three, each with an icon and words (doc 10 §7.2). */
export function SyncStatusView({ state }: { state: SyncState }) {
  const { t } = useTranslation('account');
  return (
    <span className={css.badge} data-state={state} data-testid="sync-status" role="status" title={t(`sync.${state}`)}>
      <span className={css.icon} aria-hidden="true"><Icon name={ICON[state]} size={20} /></span>
      <span className={css.text}>{t(`sync.${state}`)}</span>
    </span>
  );
}

/**
 * In the shell header, platform build only, in account mode with a synced class; hidden in classroom mode and never on
 * the stage (AppHeader decides). Loaded lazily with the `account` catalogue.
 */
export default function SyncStatusBadge() {
  const state = useSyncStatus((s) => s.state);
  return <SyncStatusView state={state} />;
}
