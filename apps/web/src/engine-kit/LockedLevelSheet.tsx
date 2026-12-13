import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { ErrorPanel } from '@/ui/ErrorPanel';
import { IconButton } from '@/ui/Button';

/**
 * What a child sees when a level a plan opens is reached anyway: from a link, the teacher's strip, or a plus level
 * that was never downloaded and the network is gone (doc 18 §7, doc 22 §3). One sentence — spoken by the caller —
 * and the way back to the levels. Never a price, a plan's name or a way to buy. `onAdults`, given only in the
 * platform build outside classroom mode, adds the small „Pentru adulți” icon that leads through the adult gate
 * (doc 04 §A).
 */
export function LockedLevelSheet({ reason, art, onBack, onAdults }: { reason: 'no-plan' | 'offline'; art?: ReactNode; onBack(): void; onAdults?(): void }) {
  const { t } = useTranslation(['game', 'common', 'shell']);
  return (
    <div data-testid="locked-sheet" data-reason={reason}>
      <ErrorPanel art={art} tone={reason === 'offline' ? 'offline' : 'locked'} message={t(reason === 'offline' ? 'locked.offline' : 'locked.noPlan')}
        actions={[{ label: t('common:back.levels'), onAction: onBack, primary: true }]} />
      {onAdults && (
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <IconButton icon="lock" data-testid="locked-adults" aria-label={t('shell:settings.adultsLabel')} onClick={onAdults} />
        </div>
      )}
    </div>
  );
}
