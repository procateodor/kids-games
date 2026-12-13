import { useTranslation } from 'react-i18next';
import type { OrgDetail } from '@poiana/shared';
import { Button } from '../Button';
import { DataTable, type DataTableColumn } from '../DataTable';
import css from './adult.module.css';

type Member = OrgDetail['members'][number];

/** A school's members (doc 22 §6): name, address (owners and admins see it), role, and what the viewer may change. */
export function MemberTable({ members, manage, selfId, onRole, onRemove }: {
  members: Member[]; manage: boolean; selfId: string;
  onRole: (m: Member, role: 'admin' | 'teacher') => void; onRemove: (m: Member) => void;
}) {
  const { t } = useTranslation('account');
  const columns: DataTableColumn<Member>[] = [
    { id: 'name', header: t('school.memberName'), cell: (m) => <>{m.name}{m.email && <><br /><span className={css.note}>{m.email}</span></>}</> },
    { id: 'role', header: t('school.role'), cell: (m) => t(`school.roles.${m.role}`) },
  ];
  if (manage) {
    columns.push({
      id: 'actions', header: t('school.actions'), hiddenHeader: true, cell: (m) => (
        <div className={css.actions}>
          {m.role !== 'owner' && m.userId !== selfId && <>
            <Button size="sm" variant="quiet" aria-label={t(m.role === 'admin' ? 'school.makeTeacherNamed' : 'school.makeAdminNamed', { name: m.name })}
              onClick={() => onRole(m, m.role === 'admin' ? 'teacher' : 'admin')}>{t(m.role === 'admin' ? 'school.makeTeacher' : 'school.makeAdmin')}</Button>
            <Button size="sm" variant="quiet" aria-label={t('school.removeNamed', { name: m.name })} onClick={() => onRemove(m)}>{t('school.remove')}</Button>
          </>}
        </div>
      ),
    });
  }
  return (
    <DataTable label={t('school.members')} columns={columns} rows={members} rowKey={(m) => m.id}
      rowProps={() => ({ 'data-testid': 'member-row' })} data-testid="member-table" />
  );
}
