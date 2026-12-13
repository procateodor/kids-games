import { useTranslation } from 'react-i18next';
import type { DeviceSummary } from '@poiana/shared';
import { Button } from '../Button';
import { DataTable } from '../DataTable';
import css from './adult.module.css';

/** „Dispozitive” (doc 22 §5): the boards paired to the adult's classes, each with its class and a way to disconnect it. */
export function DeviceList({ devices, onRevoke, format }: { devices: DeviceSummary[]; onRevoke: (d: DeviceSummary) => void; format: (iso: string) => string }) {
  const { t } = useTranslation('account');
  if (!devices.length) return <p className={css.note}>{t('devices.none')}</p>;
  return (
    <DataTable label={t('devices.list')} rows={devices} rowKey={(d) => d.id} rowProps={() => ({ 'data-testid': 'device-row' })} data-testid="device-list"
      columns={[
        { id: 'name', header: t('devices.name'), cell: (d) => <>{d.name}<br /><span className={css.note}>{t('devices.since', { date: format(d.createdAt) })}</span></> },
        { id: 'class', header: t('devices.class'), cell: (d) => d.className },
        { id: 'seen', header: t('devices.lastSeen'), cell: (d) => format(d.lastSeenAt) },
        { id: 'actions', header: t('devices.actions'), hiddenHeader: true, cell: (d) => (
          <div className={css.actions}><Button size="sm" variant="quiet" aria-label={t('devices.revokeNamed', { name: d.name })} onClick={() => onRevoke(d)}>{t('devices.revoke')}</Button></div>
        ) },
      ]} />
  );
}
