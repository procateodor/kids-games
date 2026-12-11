import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { games, levelIndex, levelsOf } from '@/platform/catalog/catalog';
import { outboxNotice, useProgress, PROGRESS_KEY } from '@/platform/progress/progressStore';
import { competencyCoverage, difficulties, progressSummary, TROUBLE_RULE } from '@/platform/progress/report';
import { downloadCsv, exportCsv } from '@/platform/progress/csv';
import { useSettings, CLASS_NAME_MAX } from '@/platform/settings/settingsStore';
import { storageStatus } from '@/platform/storage/safeStorage';
import { useLocale } from '@/platform/i18n/useLocale';
import { useIsPlayable } from '@/platform/entitlements/access';
import { CharacterRenderer, type CharacterId } from '@/engine-kit/characters/CharacterRenderer';
import { EmptyState } from '@/ui/EmptyState';
import { Banner } from '@/ui/Banner';
import { Button } from '@/ui/Button';
import { TextField } from '@/ui/forms/TextField';
import { LevelNode } from '@/ui/LevelNode';
import { LevelTable, shortDate } from '@/ui/LevelTable';
import { ProgressSummary } from '@/ui/ProgressSummary';
import { CompetencyCoverage } from '@/ui/CompetencyCoverage';
import { TroubleList, type TroubleItem } from '@/ui/TroubleList';
import { ResetDialog } from '@/ui/ResetDialog';
import css from './Progress.module.css';
import './Progress/print.css';

/** „Nu am putut citi progresul salvat.” is shown once per app start (doc 04 §C.3). */
let corruptShown = false;
/** „O parte din istoric nu a putut fi trimis” is shown once (doc 10 §7.2). */
let droppedShown = false;
const COMPACT = '(max-width: 599px)';

/** The teacher's report (doc 04 §8.2, doc 10 §6): counts and sums computed on this device; nothing names a child. */
export function Progress() {
  const { t, i18n } = useTranslation(['teacher', 'common', 'shell']);
  const { p } = useLocale();
  const navigate = useNavigate();
  const state = useProgress();
  const playable = useIsPlayable();
  const settings = useSettings();
  const [draft, setDraft] = useState(settings.className);
  const [confirm, setConfirm] = useState(false);
  const [highlighted, setHighlighted] = useState<string | null>(null);
  const [plate, setPlate] = useState<{ levelId: string; text: string } | null>(null);
  const [menu, setMenu] = useState(false);
  const [dropped] = useState(() => { const show = outboxNotice.dropped && !droppedShown; if (show) droppedShown = true; return show; });
  const [corrupt] = useState(() => { const show = !corruptShown && storageStatus.corrupt.has(PROGRESS_KEY); if (show) corruptShown = true; return show; });
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => setDraft(settings.className), [settings.className]);

  const summary = useMemo(() => progressSummary(state, levelIndex), [state]);
  const coverage = useMemo(() => competencyCoverage(state, levelIndex), [state]);
  const trouble: TroubleItem[] = useMemo(() => difficulties(state).flatMap((d) => {
    const l = levelIndex.find((x) => x.id === d.levelId);
    const lp = state.levels[d.levelId];
    if (!l || !lp) return [];
    const a = lp.totals.attempts;
    const reasons = d.reasons.map((r) => r === 'retries'
      ? t('trouble.retries', { value: t('common:count.retry', { count: Math.max(TROUBLE_RULE.retriesPerAttempt, Math.round(lp.totals.retries / a)) }) })
      : r === 'hints'
        ? t('trouble.hints', { value: t('common:count.hint', { count: Math.max(TROUBLE_RULE.hintsPerAttempt, Math.round(lp.totals.hintsShown / a)) }) })
        : t('trouble.abandons', { value: t('common:count.times', { count: lp.totals.abandons }) }));
    return [{ levelId: l.id, title: `${p(getGameTitle(l.gameId))} · ${l.order}. ${p(l.title)}`, reasons, cue: t('trouble.cue', { concept: p(l.pedagogy.newConcept) }) }];
  }), [state, t, p]);
  const played = summary.levelsCompleted > 0 || Object.values(state.levels).some((l) => l.totals.attempts > 0);
  const local = settings.activeClassId === 'local';

  const exportReport = () => {
    const text = exportCsv(state, levelIndex, {
      header: (c) => t(`csv.${c}`), gameTitle: (id) => p(getGameTitle(id)), levelTitle: (l) => p(l.title),
    });
    downloadCsv(text);
    setMenu(false);
  };
  const selectNode = (levelId: string, order: number) => {
    const lp = state.levels[levelId];
    if (!lp || lp.totals.attempts < 1) { setPlate({ levelId, text: t('notPlayed', { order }) }); return; }
    if (window.matchMedia?.(COMPACT).matches) {
      const list = [t('common:count.completion', { count: lp.completions }), t('common:count.attempt', { count: lp.totals.attempts }),
        t('common:count.retry', { count: lp.totals.retries }), t('common:count.hint', { count: lp.totals.hintsShown })].join(', ');
      setPlate({ levelId, text: t('levelNumbers', { order, list }) });
      return;
    }
    setPlate(null);
    document.getElementById(`report-row-${levelId}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    setHighlighted(levelId);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setHighlighted(null), 2000);
  };

  return (
    <div className={css.page} data-print-report>
      <div className={css.titleRow}>
        <h1 className={css.title}>{t('title')}</h1>
        {local ? (
          <div className={css.className} data-no-print>
            <TextField label={t('className')} maxLength={CLASS_NAME_MAX} value={draft} onChange={setDraft}
              onBlur={() => settings.set('className', draft.trim() || settings.className)} />
          </div>
        ) : (
          // A synced class is renamed in the adult area (`/cont/clase`), where its name is saved in the account.
          <p className={css.note} data-no-print data-testid="synced-class-name">{t('classNameSynced')}: <strong>{state.profile.name}</strong></p>
        )}
        <p className={css.note}>{t(local ? 'deviceNote' : 'deviceNoteSynced')}</p>
        <p className={css.printOnly} data-print-only>{state.profile.name} · {t('printed', { date: shortDate(new Date().toISOString(), i18n.language) })}</p>
      </div>
      {!storageStatus.available && <Banner>{t('shell:storage.unavailable')}</Banner>}
      {dropped && <Banner tone="warning">{t('outboxDropped')}</Banner>}
      {corrupt && <Banner tone="warning">{t('shell:storage.corrupt')}</Banner>}

      {!played ? (
        <EmptyState art={<CharacterRenderer character="tup" size={140} />} text={t('empty')}
          action={<Button size="md" onClick={() => navigate('/jocuri')}>{t('emptyAction')}</Button>} />
      ) : (
        <>
          <ProgressSummary summary={summary} />
          {games.map((game) => {
            const levels = levelsOf(game.id);
            const rows = levels.flatMap((l) => { const lp = state.levels[l.id]; return lp && lp.totals.attempts > 0 ? [{ level: l, progress: lp }] : []; });
            return (
              <section key={game.id} className={css.game} aria-labelledby={`report-${game.id}`} data-testid={`report-${game.id}`}>
                <h2 id={`report-${game.id}`} className={css.h2}>
                  <span className={css.mascot} aria-hidden="true"><CharacterRenderer character={game.mascot as CharacterId} size={48} /></span>
                  {p(game.title)}
                </h2>
                <ol className={css.strip} aria-label={t('strip', { game: p(game.title) })}>
                  {levels.map((l) => {
                    const lp = state.levels[l.id];
                    return (
                      <li key={l.id}>
                        <LevelNode levelId={l.id} order={l.order} title={p(l.title)} size={56} sticker={l.sticker}
                          state={lp?.completions ? 'completed' : lp?.totals.attempts ? 'started' : 'new'} onSelect={() => selectNode(l.id, l.order)}
                          locked={!playable(l.id)} />
                      </li>
                    );
                  })}
                </ol>
                <div aria-live="polite">{plate && levels.some((l) => l.id === plate.levelId) && <p className={css.plate} data-testid="strip-plate">{plate.text}</p>}</div>
                {rows.length > 0 && (
                  <div className={css.table}>
                    <LevelTable variant="report" rows={rows} highlighted={highlighted} onRowSelect={() => navigate(`/jocuri/${game.id}`)} />
                  </div>
                )}
              </section>
            );
          })}
          <CompetencyCoverage items={coverage} />
          <TroubleList items={trouble} onOpen={(id) => navigate(`/jocuri/${levelIndex.find((l) => l.id === id)?.gameId ?? ''}`)} />
          <div className={css.actions} data-no-print>
            <div className={css.exports}>
              <Button size="md" variant="quiet" icon="update" onClick={exportReport} data-testid="export-csv">{t('actions.csv')}</Button>
              <Button size="md" variant="quiet" onClick={() => window.print()}>{t('actions.print')}</Button>
            </div>
            <div className={css.exportMenu}>
              <Button size="md" variant="quiet" iconEnd="chevron-down" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>{t('actions.export')}</Button>
              {menu && (
                <div className={css.menu} role="group">
                  <Button size="md" variant="quiet" onClick={exportReport}>{t('actions.csv')}</Button>
                  <Button size="md" variant="quiet" onClick={() => { setMenu(false); window.print(); }}>{t('actions.print')}</Button>
                </div>
              )}
            </div>
            {local && <Button size="md" variant="destructive" icon="trash" onClick={() => setConfirm(true)} data-testid="report-reset">{t('actions.reset')}</Button>}
          </div>
        </>
      )}
      <ResetDialog open={confirm} onClose={() => setConfirm(false)} />
    </div>
  );
}

function getGameTitle(gameId: string) {
  return games.find((g) => g.id === gameId)?.title ?? { ro: gameId, en: gameId };
}
