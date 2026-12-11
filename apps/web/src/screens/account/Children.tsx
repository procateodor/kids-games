import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate } from 'react-router';
import { CHILDREN_MAX, type ChildCreate, type ChildSummary } from '@poiana/shared';
import { ApiError, createChild, deleteChild, fetchChildren, NetworkError, patchChild } from '@/platform/api/client';
import { useSession } from '@/platform/session/sessionStore';
import type { AuthFailure } from '@/platform/session/authApi';
import { useSettings } from '@/platform/settings/settingsStore';
import { switchClass } from '@/platform/sync/activeClass';
import { syncNow } from '@/platform/sync/scheduler';
import { Button } from '@/ui/Button';
import { Sticker } from '@/ui/Sticker';
import { ChildProfileEditor } from '@/ui/adult/ChildProfileEditor';
import { ErrorBanner, StatusBanner } from '@/ui/adult/ErrorBanner';
import { Modal } from '@/ui/overlays/Modal';
import { failureOf } from './failure';
import css from './account.module.css';

export const CHILDREN_KEY = ['children'] as const;

/**
 * Child profiles (doc 13 Phase 16, doc 17 §6): a parent's children, each a nickname, an avatar and an age band — a
 * child has no account and never signs in. A profile is a class of its own on the server, so its progress syncs.
 */
export function Children() {
  const { t } = useTranslation('account');
  const signedIn = useSession((s) => !!s.profile);
  const activeClassId = useSettings((s) => s.activeClassId);
  const list = useQuery({ queryKey: CHILDREN_KEY, queryFn: fetchChildren, retry: false, enabled: signedIn });
  const [editing, setEditing] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<ChildSummary | null>(null);
  const [failure, setFailure] = useState<AuthFailure | null>(null);
  const [news, setNews] = useState<string | null>(null);
  const [limit, setLimit] = useState(false);
  if (!signedIn) return <Navigate to="/cont/autentificare" replace />;
  const unverified = list.error instanceof ApiError && list.error.code === 'auth.unverified';
  const children = list.data?.children ?? [];

  const act = async (fn: () => Promise<unknown>, done: string) => {
    setFailure(null); setNews(null); setLimit(false);
    try { await fn(); await list.refetch(); setNews(done); return true; } catch (e) {
      if (e instanceof ApiError && e.code === 'limit.reached') setLimit(true); else setFailure(failureOf(e));
      return false;
    }
  };
  const play = async (c: ChildSummary) => {
    await switchClass(c.id, c.nickname);
    setNews(t('children.playing', { name: c.nickname }));
    void syncNow();
  };
  const confirmDelete = async () => {
    if (!deleting) return;
    const c = deleting;
    setDeleting(null);
    await act(async () => { if (c.id === activeClassId) await switchClass('local'); await deleteChild(c.id); }, t('children.deleted', { name: c.nickname }));
  };

  return (
    <>
      <h1 className={css.title}>{t('children.title')}</h1>
      <p className={css.intro}>{t('children.intro')}</p>
      <ErrorBanner failure={list.error instanceof NetworkError ? 'network' : failure} />
      {news && <StatusBanner>{news}</StatusBanner>}
      {unverified ? <StatusBanner tone="info">{t('classes.unverified')}</StatusBanner> : (
        <>
          <section className={css.section} aria-labelledby="ch-list">
            <h2 id="ch-list" className={css.sectionTitle}>{t('children.list')}</h2>
            {list.isPending && <p className={css.note}>{t('classes.loading')}</p>}
            {list.isSuccess && children.length === 0 && <p className={css.note}>{t('children.none')}</p>}
            <ul className={css.sessions}>
              {children.map((c) => (
                <li key={c.id} className={css.session} data-testid="child-row">
                  {editing === c.id ? (
                    <ChildProfileEditor initial={{ nickname: c.nickname, avatar: c.avatar, ageBand: c.ageBand }} submitLabel={t('classes.save')} onCancel={() => setEditing(null)}
                      onSubmit={async (v) => { const ok = await act(() => patchChild(c.id, v), t('children.saved', { name: v.nickname })); if (ok) setEditing(null); return ok; }} />
                  ) : (
                    <>
                      <span className={css.row}>
                        <Sticker id={c.avatar} size={40} />
                        <span><strong>{c.nickname}</strong> · {t('children.years', { band: c.ageBand.replace('-', '–') })}
                          {c.id === activeClassId && <> · <span data-testid="child-on-device">{t('classes.onDevice')}</span></>}
                          <br /><span className={css.note}>{t('classes.levels', { count: c.levelsCompleted })}</span></span>
                      </span>
                      <span className={css.row}>
                        {c.id !== activeClassId && <Button size="sm" aria-label={t('children.playNamed', { name: c.nickname })} onClick={() => void play(c)}>{t('classes.choose')}</Button>}
                        <Button size="sm" variant="quiet" aria-label={t('children.editNamed', { name: c.nickname })} onClick={() => setEditing(c.id)}>{t('children.edit')}</Button>
                        <Button size="sm" variant="quiet" aria-label={t('children.deleteNamed', { name: c.nickname })} onClick={() => setDeleting(c)}>{t('children.delete')}</Button>
                      </span>
                    </>
                  )}
                </li>
              ))}
            </ul>
          </section>
          <section className={css.section} aria-labelledby="ch-new">
            <h2 id="ch-new" className={css.sectionTitle}>{t('children.new')}</h2>
            {limit || children.length >= CHILDREN_MAX ? <p className={css.note} data-testid="child-limit">{t('children.limit', { count: CHILDREN_MAX })}</p>
              : <ChildProfileEditor submitLabel={t('children.create')} onSubmit={(v: ChildCreate) => act(() => createChild(v), t('children.created', { name: v.nickname }))} />}
          </section>
        </>
      )}
      <Modal open={!!deleting} onClose={() => setDeleting(null)} role="alertdialog" title={t('children.deleteTitle', { name: deleting?.nickname ?? '' })}
        footer={<><Button variant="quiet" autoFocus onClick={() => setDeleting(null)}>{t('classes.cancel')}</Button><Button variant="destructive" onClick={() => void confirmDelete()}>{t('children.delete')}</Button></>}>
        <p>{t('children.deleteBody')}</p>
      </Modal>
    </>
  );
}
