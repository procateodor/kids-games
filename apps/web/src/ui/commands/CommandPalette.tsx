import { useMemo, type ReactNode } from 'react';
import { Command } from 'cmdk';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { games, levelIndex, getGame } from '@/platform/catalog/catalog';
import { useSettings } from '@/platform/settings/settingsStore';
import { useLocale } from '@/platform/i18n/useLocale';
import { Modal } from '../overlays/Modal';
import { Icon, type IconName } from '../icons/Icon';
import css from './CommandPalette.module.css';

const PLATFORM = import.meta.env.VITE_PLATFORM === 'on';
/** Diacritics do not count when searching: „gradina” finds „Grădina”, „tup” finds „Țup”. */
const fold = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
const filter = (value: string, search: string, keywords: string[] = []) => {
  const words = fold(search).split(/\s+/).filter(Boolean);
  const hay = fold([value, ...keywords].join(' '));
  return words.every((w) => hay.includes(w)) ? (hay.startsWith(words[0] ?? '') ? 1 : 0.5) : 0;
};

interface Entry { id: string; label: string; hint?: string; icon: IconName; keywords?: string[]; run(): void }

/**
 * The command palette (D-117, cmdk inside our own dialog): pages, games, every level and the settings an adult changes
 * often, filtered as they type (diacritics ignored), with the arrow keys and Enter. Opened by CommandHost.
 */
export default function CommandPalette({ onClose }: { onClose(): void }) {
  const { t } = useTranslation('shell');
  const { p } = useLocale();
  const navigate = useNavigate();
  const set = useSettings((s) => s.set);
  const classroom = useSettings((s) => s.classroomMode);

  const groups = useMemo(() => {
    const go = (to: string) => () => { navigate(to); onClose(); };
    const pages: Entry[] = [
      { id: 'p-games', label: t('commands.pages.games'), icon: 'levels', run: go('/jocuri/') },
      { id: 'p-album', label: t('commands.pages.album'), icon: 'sticker', run: go('/album') },
      { id: 'p-progress', label: t('commands.pages.progress'), icon: 'star', run: go('/progres') },
      ...(PLATFORM ? ([
        { id: 'p-account', label: t('commands.pages.account'), icon: 'home', run: go('/cont') },
        { id: 'p-classes', label: t('commands.pages.classes'), icon: 'teacher', run: go('/cont/clase') },
        { id: 'p-children', label: t('commands.pages.children'), icon: 'teacher', run: go('/cont/copii') },
        { id: 'p-devices', label: t('commands.pages.devices'), icon: 'globe', run: go('/cont/dispozitive') },
        { id: 'p-plan', label: t('commands.pages.plan'), icon: 'star', run: go('/cont/abonament') },
        { id: 'p-security', label: t('commands.pages.security'), icon: 'lock', run: go('/cont/securitate') },
        { id: 'p-data', label: t('commands.pages.data'), icon: 'info', run: go('/cont/date') },
      ] as Entry[]) : []),
    ];
    const gameEntries: Entry[] = games.map((g) => ({ id: `g-${g.id}`, label: p(g.title), hint: p(g.tagline), icon: 'play', run: go(`/jocuri/${g.id}/`) }));
    const levelEntries: Entry[] = levelIndex.map((l) => {
      const game = getGame(l.gameId);
      return {
        id: `l-${l.id}`, label: `${l.order}. ${p(l.title)}`, hint: game ? p(game.title) : undefined, icon: 'next',
        keywords: [l.id, game ? p(game.title) : ''], run: go(`/joaca/${l.gameId}/${l.id}`),
      };
    });
    const settings: Entry[] = [
      { id: 's-light', label: t('commands.settings.light'), icon: 'sun', run: () => { set('theme', 'light'); onClose(); } },
      { id: 's-dark', label: t('commands.settings.dark'), icon: 'moon', run: () => { set('theme', 'dark'); onClose(); } },
      { id: 's-system', label: t('commands.settings.system'), icon: 'auto', run: () => { set('theme', 'system'); onClose(); } },
      { id: 's-ro', label: 'Română', icon: 'globe', keywords: ['limba', 'language'], run: () => { set('locale', 'ro'); onClose(); } },
      { id: 's-en', label: 'English', icon: 'globe', keywords: ['limba', 'language'], run: () => { set('locale', 'en'); onClose(); } },
      { id: 's-class', label: t(classroom ? 'commands.settings.classroomOff' : 'commands.settings.classroomOn'), icon: 'teacher', run: () => { set('classroomMode', !classroom); onClose(); } },
    ];
    return [
      { heading: t('commands.groups.pages'), entries: pages },
      { heading: t('commands.groups.games'), entries: gameEntries },
      { heading: t('commands.groups.settings'), entries: settings },
      { heading: t('commands.groups.levels'), entries: levelEntries },
    ];
  }, [t, p, navigate, onClose, set, classroom]);

  return (
    <Modal open onClose={onClose} title={t('commands.title')}>
      <Command label={t('commands.title')} filter={filter} loop className={css.command}>
        <div className={css.search}>
          <Icon name="search" size={22} />
          <Command.Input autoFocus placeholder={t('commands.placeholder')} className={css.input} />
        </div>
        <Command.List className={css.list}>
          <Command.Empty className={css.empty}>{t('commands.empty')}</Command.Empty>
          {groups.map((g) => (
            <Command.Group key={g.heading} heading={g.heading} className={css.group}>
              {g.entries.map((e) => <Item key={e.id} entry={e} />)}
            </Command.Group>
          ))}
        </Command.List>
      </Command>
    </Modal>
  );
}

function Item({ entry }: { entry: Entry }): ReactNode {
  return (
    <Command.Item value={`${entry.label} ${entry.id}`} keywords={entry.keywords} onSelect={entry.run} className={css.item}>
      <span className={css.icon} aria-hidden="true"><Icon name={entry.icon} size={20} /></span>
      <span className={css.label}>{entry.label}</span>
      {entry.hint && <span className={css.hint}>{entry.hint}</span>}
    </Command.Item>
  );
}
