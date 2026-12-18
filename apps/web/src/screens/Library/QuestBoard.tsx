import { useTranslation } from 'react-i18next';
import { getGame, levelIndex } from '@/platform/catalog/catalog';
import { useProgress } from '@/platform/progress/progressStore';
import { endlessBestToday, useProfileProgression, useProgression } from '@/platform/progression/progressionStore';
import { dayContext, dayKey, levelStars, questProgress, questsFor, rewardFor } from '@/platform/progression/rules';
import { showToast } from '@/ui/toastStore';
import { Card } from '@/ui/Card';
import { Button } from '@/ui/Button';
import { Icon } from '@/ui/icons/Icon';
import { ProgressBar } from '@/ui/Progress';
import css from './QuestBoard.module.css';

/**
 * Today's quests on the games page's cap (D-119): three small goals, the same all day, new ones tomorrow. A finished
 * quest opens a surprise (one of the child's stickers turns golden). Nothing is lost by skipping a day: no streak, no
 * countdown, no reminder.
 */
export function QuestBoard() {
  const { t } = useTranslation('library');
  const progress = useProgress();
  const profile = progress.profile.id;
  const data = useProfileProgression(profile);
  const day = dayKey();
  const quests = questsFor(day, { endless: !!getGame('gradina-ilincai') });
  const ctx = dayContext(day, progress.levels, progress.history, endlessBestToday(data, day));
  const rows = quests.map((q) => ({ q, at: Math.min(q.target, questProgress(q, ctx)), claimed: data.claimed.includes(q.id) }));
  const finished = rows.filter((r) => r.claimed).length;
  const text = (q: (typeof quests)[number]) => t(`quests.kind.${q.kind}`, { count: q.target });

  const open = (id: string) => {
    const earned = Object.values(progress.levels).filter((l) => l.completions > 0).map((l) => l.levelId);
    const golden = rewardFor(id, earned, data.golden);
    useProgression.getState().claim(profile, id, golden);
    showToast({ text: golden ? t('quests.reward') : t('quests.opened'), tone: 'success' });
  };

  return (
    <Card as="section" material="glass" className={css.board} aria-labelledby="quests-h" data-testid="quest-board">
      <header className={css.top}>
        <h2 id="quests-h" className={css.title}><Icon name="map" size={22} />{t('quests.title')}</h2>
        <span className={css.tally}>{t('quests.progress', { done: finished, total: rows.length })}</span>
      </header>
      <ol className={css.list}>
        {rows.map(({ q, at, claimed }) => (
          <li key={q.id} className={css.quest} data-state={claimed ? 'claimed' : at >= q.target ? 'ready' : 'going'}>
            <span className={css.mark} aria-hidden="true"><Icon name={claimed ? 'check' : at >= q.target ? 'sticker' : 'star'} size={18} /></span>
            <span className={css.what}>
              <span className={css.text}>{text(q)}</span>
              {!claimed && at < q.target && <ProgressBar value={at} max={q.target} label={text(q)} showValue />}
            </span>
            {claimed ? <span className={css.done}>{t('quests.done')}</span>
              : at >= q.target ? <Button variant="sun" size="sm" icon="sticker" className={css.claim} onClick={() => open(q.id)} aria-label={t('quests.claimLabel', { quest: text(q) })}>{t('quests.claim')}</Button>
              : null}
          </li>
        ))}
      </ol>
      <p className={css.foot}>{finished === rows.length ? t('quests.allDone') : t('quests.calm')}</p>
    </Card>
  );
}

/** What the child has collected, on the cap under the title: stars, levels solved and golden stickers (D-119). */
export function Collected() {
  const { t } = useTranslation('library');
  const progress = useProgress();
  const data = useProfileProgression(progress.profile.id);
  const stars = levelIndex.reduce((n, l) => n + levelStars(l.id, data.stars, progress.levels, progress.history), 0);
  const solved = Object.values(progress.levels).filter((l) => l.completions > 0).length;
  if (solved === 0) return null;
  return (
    <ul className={css.collected} aria-label={t('stats.label')}>
      <li className={css.stat} data-kind="stars"><Icon name="star-solid" size={20} />{t('stats.stars', { count: stars })}</li>
      <li className={css.stat}><Icon name="check" size={20} />{t('stats.solved', { count: solved })}</li>
      {data.golden.length > 0 && <li className={css.stat} data-kind="golden"><Icon name="sticker" size={20} />{t('stats.golden', { count: data.golden.length })}</li>}
    </ul>
  );
}
