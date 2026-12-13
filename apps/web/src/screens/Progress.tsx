import { AdultScope } from '@/ui/adult/AdultScope';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { games, levelIndex, levelsOf } from '@/platform/catalog/catalog';
import { pedagogyOf } from '@/platform/catalog/pedagogy';
import { outboxNotice, useProgress, PROGRESS_KEY } from '@/platform/progress/progressStore';
import { competencyCoverage, difficulties, progressSummary, TROUBLE_RULE } from '@/platform/progress/report';
import { downloadCsv, exportCsv } from '@/platform/progress/csv';
import { useSettings, CLASS_NAME_MAX } from '@/platform/settings/settingsStore';
import { storageStatus } from '@/platform/storage/safeStorage';
import { useDocumentTitle } from '@/ui/useDocumentTitle';
import { useLocale } from '@/platform/i18n/useLocale';
import { useIsPlayable } from '@/platform/entitlements/access';
import { CharacterRenderer, type CharacterId } from '@/engine-kit/characters/CharacterRenderer';
import { EmptyState } from '@/ui/EmptyState';
import { Banner } from '@/ui/Banner';
import { Button } from '@/ui/Button';
import { TextField } from '@/ui/forms/TextField';
import { LevelNode } from '@/ui/LevelNode';
import { LevelTable, shortDate } from '@/ui/LevelTable';
import { Card } from '@/ui/Card';
import { Page, Section } from '@/ui/page/Page';
import { MascotDisc } from '@/ui/MascotDisc';
import { Callout } from '@/ui/Callout';
import { LazyMenu } from '@/ui/lazy';
import { CompetencyCoverage } from '@/ui/CompetencyCoverage';
import { TroubleList, type TroubleItem } from '@/ui/TroubleList';
import { ResetDialog } from '@/ui/ResetDialog';
import { SummaryTiles } from './Progress/Summary';
import { LevelCards } from './Progress/LevelCards';
import css from './Progress.module.css';
import './Progress/print.css';

/** „Nu am putut citi progresul salvat.” is shown once per app start (doc 04 §C.3). */
let corruptShown = false;
/** „O parte din istoric nu a putut fi trimis” is shown once (doc 10 §7.2). */
let droppedShown = false;
const COMPACT = '(max-width: 599px)';

/**
 * The teacher's report (doc 04 §8.2, doc 10 §6): counts and sums computed on this device; nothing names a child. At home
 * (class mode off, no synced class) it is „Progresul copilului”, without the class name; the empty state's button is the
 * album's („Hai la joacă”, the sun button).
 */
export function Progress() {
  const { t, i18n } = useTranslation(['teacher', 'common', 'shell']);
  const { p } = useLocale();
  useDocumentTitle(t('shell:seo.progress'));
  const navigate = useNavigate();
  const state = useProgress();
  const playable = useIsPlayable();
  const settings = useSettings();
  const [draft, setDraft] = useState(settings.className);
  const [confirm, setConfirm] = useState(false);
  const [highlighted, setHighlighted] = useState<string | null>(null);
  const [plate, setPlate] = useState<{ levelId: string; text: string } | null>(null);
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
    return [{ levelId: l.id, title: `${p(getGameTitle(l.gameId))} · ${l.order}. ${p(l.title)}`, reasons, cue: t('trouble.cue', { concept: p(pedagogyOf(l.id).newConcept) }) }];
  }), [state, t, p]);
  const played = summary.levelsCompleted > 0 || Object.values(state.levels).some((l) => l.totals.attempts > 0);
  const local = settings.activeClassId === 'local';
  // At home (this device's own progress, class mode off) the page speaks of the child, not of a class: no class name.
  const home = local && !settings.classroomMode;

  const exportReport = () => {
    const text = exportCsv(state, levelIndex, {
      header: (c) => t(`csv.${c}`), gameTitle: (id) => p(getGameTitle(id)), levelTitle: (l) => p(l.title),
    });
    downloadCsv(text);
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

  const className = local ? (
    <Card material="glass" className={css.classPlate} data-no-print>
      <TextField label={t('className')} maxLength={CLASS_NAME_MAX} value={draft} onChange={setDraft}
        onBlur={() => settings.set('className', draft.trim() || settings.className)} />
    </Card>
  ) : (
    // A synced class is renamed in the adult area (`/cont/clase`), where its name is saved in the account.
    <Card material="glass" className={css.classPlate} data-no-print>
      <p className={css.synced} data-testid="synced-class-name">{t('classNameSynced')}: <strong>{state.profile.name}</strong></p>
    </Card>
  );

  return (
    <div data-print-report>
      <Page scene="progress" overline={home ? undefined : state.profile.name} title={t(home ? 'titleHome' : 'title')}
        lead={t(local ? 'deviceNote' : 'deviceNoteSynced')} aside={home ? undefined : className}>
        <p className={css.printOnly} data-print-only>{home ? t('titleHome') : state.profile.name} · {t('printed', { date: shortDate(new Date().toISOString(), i18n.language) })}</p>
        {(!storageStatus.available || dropped || corrupt) && (
          <div className={css.banners}>
            {!storageStatus.available && <Banner>{t('shell:storage.unavailable')}</Banner>}
            {dropped && <Banner tone="warning">{t('outboxDropped')}</Banner>}
            {corrupt && <Banner tone="warning">{t('shell:storage.corrupt')}</Banner>}
          </div>
        )}

        {!played ? (
          <EmptyState art={<CharacterRenderer character="martinel" size={140} />} text={t('empty')}
            action={<Button variant="sun" size="lg" icon="play" onClick={() => navigate('/jocuri/')}>{t('emptyAction')}</Button>} />
        ) : (
          // The report itself is the grown-ups' part: AdultScope gives its buttons, and the dialogs it opens, the flat adult
          // form (ui/Button, D-105). A box-less wrapper (display: contents), so the page's rhythm still spaces its sections.
          <AdultScope className={css.report}>
            <Section overline={t('summary.label')}>
              <SummaryTiles summary={summary} />
            </Section>
            <div className={css.games}>
              {games.map((game) => {
                const levels = levelsOf(game.id);
                const rows = levels.flatMap((l) => { const lp = state.levels[l.id]; return lp && lp.totals.attempts > 0 ? [{ level: l, progress: lp }] : []; });
                const done = levels.filter((l) => (state.levels[l.id]?.completions ?? 0) > 0).length;
                return (
                  <Card as="section" key={game.id} className={css.game} aria-labelledby={`report-${game.id}`} data-testid={`report-${game.id}`}>
                    <div className={css.gameHead}>
                      <h2 id={`report-${game.id}`} className={css.h2}>
                        <MascotDisc who={game.mascot} size="md" tint={TINT[game.mascot] ?? '--selected-bg'}
                          fallback={<CharacterRenderer character={game.mascot as CharacterId} size={44} />} />
                        {p(game.title)}
                      </h2>
                      <span className={css.meta}>{t('summary.levels')}: {t('summary.levelsValue', { done, total: levels.length })}</span>
                    </div>
                    <ol className={css.strip} aria-label={t('strip', { game: p(game.title) })}>
                      {levels.map((l) => {
                        const lp = state.levels[l.id];
                        return (
                          <li key={l.id}>
                            <LevelNode levelId={l.id} order={l.order} title={p(l.title)} size="sm" material="paper" sticker={l.sticker}
                              state={lp?.completions ? 'completed' : lp?.totals.attempts ? 'started' : 'new'} onSelect={() => selectNode(l.id, l.order)}
                              locked={!playable(l.id)} />
                          </li>
                        );
                      })}
                    </ol>
                    <div aria-live="polite">{plate && levels.some((l) => l.id === plate.levelId) && <Callout tone="plate" live={false} data-testid="strip-plate">{plate.text}</Callout>}</div>
                    {rows.length > 0 && (
                      <>
                        <div className={css.table}>
                          <LevelTable variant="report" rows={rows} highlighted={highlighted} onRowSelect={() => navigate(`/jocuri/${game.id}/`)} />
                        </div>
                        <div className={css.phoneOnly}><LevelCards rows={rows} onOpen={() => navigate(`/jocuri/${game.id}/`)} /></div>
                      </>
                    )}
                  </Card>
                );
              })}
            </div>
            <div className={css.pair}>
              <div className={css.panel}><CompetencyCoverage items={coverage} /></div>
              <div className={css.panel}><TroubleList items={trouble} onOpen={(id) => navigate(`/jocuri/${levelIndex.find((l) => l.id === id)?.gameId ?? ''}/`)} /></div>
            </div>
            <div className={css.actions} data-no-print>
              <div className={css.exports}>
                <Button size="md" variant="quiet" icon="update" onClick={exportReport} data-testid="export-csv">{t('actions.csv')}</Button>
                <Button size="md" variant="quiet" onClick={() => window.print()}>{t('actions.print')}</Button>
              </div>
              <div className={css.exportMenu}>
                <LazyMenu label={t('actions.export')} variant="quiet" onAction={(id) => (id === 'csv' ? exportReport() : window.print())}
                  items={[{ id: 'csv', label: t('actions.csv') }, { id: 'print', label: t('actions.print') }]} />
              </div>
              {local && <Button size="md" variant="destructive" icon="trash" onClick={() => setConfirm(true)} data-testid="report-reset">{t('actions.reset')}</Button>}
            </div>
          </AdultScope>
        )}
      </Page>
      <ResetDialog open={confirm} onClose={() => setConfirm(false)} />
    </div>
  );
}

/** Each friend's disc tint on its report card. */
const TINT: Record<string, string> = { tup: '--status-success-bg', martinel: '--status-retry-bg' };

function getGameTitle(gameId: string) {
  return games.find((g) => g.id === gameId)?.title ?? { ro: gameId, en: gameId };
}
