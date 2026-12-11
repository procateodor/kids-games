import { useTranslation } from 'react-i18next';
import type { DeviceSummary } from '@poiana/shared';
import { Button } from '../Button';
import css from './adult.module.css';

/** „Dispozitive” (doc 22 §5): the boards paired to the adult's classes, each with its class and a way to disconnect it. */
export function DeviceList({ devices, onRevoke, format }: { devices: DeviceSummary[]; onRevoke: (d: DeviceSummary) => void; format: (iso: string) => string }) {
  const { t } = useTranslation('account');
  if (!devices.length) return <p className={css.note}>{t('devices.none')}</p>;
  return (
    <table className={css.table} data-testid="device-list">
      <thead><tr><th scope="col">{t('devices.name')}</th><th scope="col">{t('devices.class')}</th><th scope="col">{t('devices.lastSeen')}</th><th scope="col"><span className="visually-hidden">{t('devices.actions')}</span></th></tr></thead>
      <tbody>
        {devices.map((d) => (
          <tr key={d.id} data-testid="device-row">
            <td>{d.name}<br /><span className={css.note}>{t('devices.since', { date: format(d.createdAt) })}</span></td>
            <td>{d.className}</td>
            <td>{format(d.lastSeenAt)}</td>
            <td><div className={css.actions}><Button size="sm" variant="quiet" aria-label={t('devices.revokeNamed', { name: d.name })} onClick={() => onRevoke(d)}>{t('devices.revoke')}</Button></div></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
