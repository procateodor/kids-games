import { useTranslation } from 'react-i18next';
import type { OrgDetail } from '@poiana/shared';
import { Button } from '../Button';
import css from './adult.module.css';

type Member = OrgDetail['members'][number];

/** A school's members (doc 22 §6): name, address (owners and admins see it), role, and what the viewer may change. */
export function MemberTable({ members, manage, selfId, onRole, onRemove }: {
  members: Member[]; manage: boolean; selfId: string;
  onRole: (m: Member, role: 'admin' | 'teacher') => void; onRemove: (m: Member) => void;
}) {
  const { t } = useTranslation('account');
  return (
    <table className={css.table} data-testid="member-table">
      <thead><tr><th scope="col">{t('school.memberName')}</th><th scope="col">{t('school.role')}</th>{manage && <th scope="col"><span className="visually-hidden">{t('school.actions')}</span></th>}</tr></thead>
      <tbody>
        {members.map((m) => (
          <tr key={m.id} data-testid="member-row">
            <td>{m.name}{m.email && <><br /><span className={css.note}>{m.email}</span></>}</td>
            <td>{t(`school.roles.${m.role}`)}</td>
            {manage && (
              <td><div className={css.actions}>
                {m.role !== 'owner' && m.userId !== selfId && <>
                  <Button size="sm" variant="quiet" aria-label={t(m.role === 'admin' ? 'school.makeTeacherNamed' : 'school.makeAdminNamed', { name: m.name })}
                    onClick={() => onRole(m, m.role === 'admin' ? 'teacher' : 'admin')}>{t(m.role === 'admin' ? 'school.makeTeacher' : 'school.makeAdmin')}</Button>
                  <Button size="sm" variant="quiet" aria-label={t('school.removeNamed', { name: m.name })} onClick={() => onRemove(m)}>{t('school.remove')}</Button>
                </>}
              </div></td>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
