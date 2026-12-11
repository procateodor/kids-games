import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Navigate } from 'react-router';
import type { ClassSummary } from '@poiana/shared';
import { ApiError, createClass, fetchClasses, NetworkError, patchClass } from '@/platform/api/client';
import { useProgress } from '@/platform/progress/progressStore';
import { useSession } from '@/platform/session/sessionStore';
import type { AuthFailure } from '@/platform/session/authApi';
import { useSettings } from '@/platform/settings/settingsStore';
import { addLocalProgress, localHistory, resetClass, switchClass } from '@/platform/sync/activeClass';
import { markOffered, wasOffered } from '@/platform/sync/outbox';
import { syncNow } from '@/platform/sync/scheduler';
import { Button } from '@/ui/Button';
import { ErrorBanner, StatusBanner } from '@/ui/adult/ErrorBanner';
import { FormTextField } from '@/ui/adult/formBindings';
import { Modal } from '@/ui/overlays/Modal';
import { classForm } from './forms';
import css from './account.module.css';

export const CLASSES_KEY = ['classes'] as const;

const failureOf = (e: unknown): AuthFailure =>
  e instanceof NetworkError ? 'network'
    : e instanceof ApiError
      ? e.code === 'rate.limited' ? 'rateLimited' : e.code === 'client.outdated' ? 'outdated' : e.code === 'service.unavailable' ? 'maintenance' : 'unknown'
      : 'network';

/**
 * The classes screen (doc 10 §7.1, §7.3; doc 22 §5 was not available, so its layout is this project's): create,
 * rename, archive, choose the class this device plays as, and reset a synced class's progress. Behind the adult gate.
 */
export function Classes() {
  const { t, i18n } = useTranslation('account');
  const signedIn = useSession((s) => !!s.profile);
  const activeClassId = useSettings((s) => s.activeClassId);
  const deviceName = useProgress((s) => s.profile.name);
  const list = useQuery({ queryKey: CLASSES_KEY, queryFn: fetchClasses, retry: false });
  const [failure, setFailure] = useState<AuthFailure | null>(null);
  const [news, setNews] = useState<string | null>(null);
  const [offer, setOffer] = useState<ClassSummary | null>(null);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [resetting, setResetting] = useState<ClassSummary | null>(null);
  const [limitNote, setLimitNote] = useState(false);
  const create = useForm({ resolver: zodResolver(classForm), defaultValues: { name: '' } });
  const rename = useForm({ resolver: zodResolver(classForm), defaultValues: { name: '' } });

  if (!signedIn) return <Navigate to="/cont/autentificare" replace />;
  const unverified = list.error instanceof ApiError && list.error.code === 'auth.unverified';
  const classes = list.data?.classes ?? [];
  const active = classes.filter((c) => !c.archived);
  const ownActive = active.filter((c) => !c.org);
  const archived = classes.filter((c) => c.archived);
  const mayCreate = !list.data || list.data.capabilities.multiple || ownActive.length === 0;
  const fmt = (d: string) => new Intl.DateTimeFormat(i18n.language === 'en' ? 'en-GB' : 'ro-RO', { dateStyle: 'medium' }).format(new Date(d));

  const act = async (fn: () => Promise<unknown>, done?: string) => {
    setFailure(null); setNews(null); setLimitNote(false);
    try { await fn(); await list.refetch(); if (done) setNews(done); return true; } catch (e) {
      if (e instanceof ApiError && e.code === 'capability.required') setLimitNote(true); else setFailure(failureOf(e));
      return false;
    }
  };
  const onCreate = create.handleSubmit(async (v) => {
    if (await act(() => createClass(v.name), t('classes.created', { name: v.name }))) create.reset();
  });
  const onRename = (c: ClassSummary) => rename.handleSubmit(async (v) => {
    if (await act(async () => {
      await patchClass(c.id, { name: v.name });
      if (c.id === activeClassId) useProgress.getState().applyRemote({ history: [], resetAt: null, name: v.name });
    }, t('classes.renamed'))) setRenaming(null);
  });
  const choose = async (c: ClassSummary | null) => {
    setFailure(null); setNews(null);
    await switchClass(c?.id ?? 'local', c?.name);
    if (c && !wasOffered(c.id) && localHistory().length > 0) setOffer(c);
    else setNews(t('classes.chosen', { name: c?.name ?? useSettings.getState().className }));
    void syncNow();
  };
  const answerOffer = (add: boolean) => {
    if (!offer) return;
    markOffered(offer.id);
    const n = add ? addLocalProgress(offer.id) : 0;
    setNews(add ? t('classes.added', { count: n, name: offer.name }) : t('classes.chosen', { name: offer.name }));
    setOffer(null);
    if (add) void syncNow();
  };
  const archive = (c: ClassSummary, value: boolean) => act(async () => {
    if (value && c.id === activeClassId) await switchClass('local');
    await patchClass(c.id, { archived: value });
  }, t(value ? 'classes.archivedDone' : 'classes.restoredDone', { name: c.name }));
  const confirmReset = () => {
    if (!resetting) return;
    resetClass(resetting.id);
    setNews(t('classes.resetDone', { name: resetting.name }));
    setResetting(null);
    void syncNow().then(() => list.refetch());
  };

  return (
    <>
      <h1 className={css.title}>{t('classes.title')}</h1>
      <p className={css.intro}>{t('classes.intro')}</p>
      <ErrorBanner failure={list.error instanceof NetworkError ? 'network' : failure} />
      {news && <StatusBanner>{news}</StatusBanner>}

      <section className={css.section} aria-labelledby="cls-device">
        <h2 id="cls-device" className={css.sectionTitle}>{t('classes.device')}</h2>
        <p data-testid="device-class">{t('classes.playsAs', { name: deviceName })}</p>
        <p className={css.note}>{t(activeClassId === 'local' ? 'classes.localNote' : 'classes.syncedNote')}</p>
        {activeClassId !== 'local' && (
          <div><Button variant="secondary" onClick={() => void choose(null)}>{t('classes.useLocal')}</Button></div>
        )}
      </section>

      {offer && (
        <section className={css.section} aria-labelledby="cls-offer" data-testid="add-offer">
          <h2 id="cls-offer" className={css.sectionTitle}>{t('classes.offerTitle')}</h2>
          <p>{t('classes.offer', { name: offer.name })}</p>
          <p className={css.note}>{t('classes.offerNote')}</p>
          <div className={css.row}>
            <Button onClick={() => answerOffer(true)}>{t('classes.offerAdd')}</Button>
            <Button variant="quiet" onClick={() => answerOffer(false)}>{t('classes.offerLater')}</Button>
          </div>
        </section>
      )}

      {unverified ? <StatusBanner tone="info">{t('classes.unverified')}</StatusBanner> : (
        <section className={css.section} aria-labelledby="cls-list">
          <h2 id="cls-list" className={css.sectionTitle}>{t('classes.list')}</h2>
          {list.isPending && <p className={css.note}>{t('classes.loading')}</p>}
          {list.isSuccess && active.length === 0 && <p className={css.note}>{t('classes.none')}</p>}
          <ul className={css.sessions}>
            {active.map((c) => (
              <li key={c.id} className={css.session} data-testid="class-row">
                {renaming === c.id ? (
                  <form className={css.form} onSubmit={(e) => void onRename(c)(e)} noValidate>
                    <FormTextField control={rename.control} name="name" label={t('classes.nameLabel')} helper={t('classes.nameHelper')} maxLength={30} />
                    <div className={css.row}>
                      <Button type="submit" variant="secondary" disabled={rename.formState.isSubmitting}>{t('classes.save')}</Button>
                      <Button variant="quiet" onClick={() => setRenaming(null)}>{t('classes.cancel')}</Button>
                    </div>
                  </form>
                ) : (
                  <>
                    <span>
                      <strong>{c.name}</strong>
                      {c.org && <> · <span>{t('classes.ofSchool', { school: c.org.name })}</span></>}
                      {c.id === activeClassId && <> · <span data-testid="class-on-device">{t('classes.onDevice')}</span></>}
                      <br /><span className={css.note}>
                        {t('classes.levels', { count: c.levelsCompleted })} · {c.lastActivityAt ? t('classes.lastActivity', { date: fmt(c.lastActivityAt) }) : t('classes.noActivity')}
                      </span>
                    </span>
                    <span className={css.row}>
                      {c.id !== activeClassId && <Button size="sm" onClick={() => void choose(c)}>{t('classes.choose')}</Button>}
                      {c.manage && <>
                        <Button size="sm" variant="quiet" aria-label={t('classes.renameNamed', { name: c.name })} onClick={() => { rename.reset({ name: c.name }); setRenaming(c.id); }}>{t('classes.rename')}</Button>
                        <Button size="sm" variant="quiet" aria-label={t('classes.archiveNamed', { name: c.name })} onClick={() => void archive(c, true)}>{t('classes.archive')}</Button>
                        <Button size="sm" variant="quiet" aria-label={t('classes.resetNamed', { name: c.name })} onClick={() => setResetting(c)}>{t('classes.reset')}</Button>
                      </>}
                    </span>
                  </>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {!unverified && (
        <section className={css.section} aria-labelledby="cls-new">
          <h2 id="cls-new" className={css.sectionTitle}>{t('classes.new')}</h2>
          {limitNote || !mayCreate ? <p className={css.note} data-testid="class-limit">{t('classes.limit')}</p> : (
            <form className={css.form} onSubmit={(e) => void onCreate(e)} noValidate>
              <FormTextField control={create.control} name="name" label={t('classes.nameLabel')} helper={t('classes.nameHelper')} maxLength={30} />
              <div><Button type="submit" disabled={create.formState.isSubmitting || list.error instanceof NetworkError}>{t('classes.create')}</Button></div>
            </form>
          )}
        </section>
      )}

      {archived.length > 0 && (
        <section className={css.section} aria-labelledby="cls-archived">
          <h2 id="cls-archived" className={css.sectionTitle}>{t('classes.archived')}</h2>
          <ul className={css.sessions}>
            {archived.map((c) => (
              <li key={c.id} className={css.session}>
                <span>{c.name}</span>
                <Button size="sm" variant="quiet" aria-label={t('classes.restoreNamed', { name: c.name })} onClick={() => void archive(c, false)}>{t('classes.restore')}</Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Modal open={!!resetting} onClose={() => setResetting(null)} role="alertdialog" title={t('classes.resetTitle', { name: resetting?.name ?? '' })}
        footer={<><Button variant="quiet" autoFocus onClick={() => setResetting(null)}>{t('classes.cancel')}</Button><Button variant="destructive" onClick={confirmReset}>{t('classes.reset')}</Button></>}>
        <p>{t('classes.resetBody')}</p>
      </Modal>
    </>
  );
}
