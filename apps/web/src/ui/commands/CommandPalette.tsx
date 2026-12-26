import { useMemo, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { GraduationCap, House, Laptop, Lock, Monitor, Moon, Shield, Star, Sun, Target, Trophy, Users, Globe, FileText, LayoutGrid, Smile } from 'lucide-react';
import {
  CommandDialog, CommandEmpty, CommandFooter, CommandGroup, CommandInput, CommandItem, CommandList, cn,
} from '@poiana/ui';
import { GAMES, GAMES_PATH, LEAGUE_PATH, PROFILE_PATH, QUESTS_PATH, gamePath } from '@/games/registry';
import { GameIcon } from '@/games/icons';
import { themeChosen } from '@/platform/settings/theme';
import { useSettings } from '@/platform/settings/settingsStore';
import type { Locale } from '@poiana/shared';
import '@/design/ui.css';

const PLATFORM = import.meta.env.VITE_PLATFORM === 'on';
/** Diacritics do not count when searching: „gradina” finds „Grădina”, „sarpe” finds „Șarpele”. */
const fold = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
const filter = (value: string, search: string, keywords: string[] = []) => {
  const words = fold(search).split(/\s+/).filter(Boolean);
  const hay = fold([value, ...keywords].join(' '));
  return words.every((w) => hay.includes(w)) ? (hay.startsWith(words[0] ?? '') ? 1 : 0.5) : 0;
};

interface Entry { id: string; label: string; icon: ReactNode; tone: string; keywords?: string[]; run(): void }

/**
 * The global search and command palette (D-117, D-128): the bar's search field, or Ctrl+K (⌘K on a Mac), opens it on
 * every page. The games, the pages and the settings changed often, filtered as one types (diacritics ignored), with the
 * arrow keys and Enter. In the library's look (`CommandDialog`); opened by CommandHost.
 */
export default function CommandPalette({ open, onClose, onLeave }: { open: boolean; onClose(): void; /** Closed by going to another page. */ onLeave(): void }) {
  const { t } = useTranslation('shell');
  const navigate = useNavigate();
  const set = useSettings((s) => s.set);
  const classroom = useSettings((s) => s.classroomMode);
  const locale = useSettings((s) => s.locale) as Locale;

  const groups = useMemo(() => {
    const go = (to: string) => () => { navigate(to); onLeave(); };
    // every game of the registry (D-143), found by its name in either language and by its own keywords
    const games: Entry[] = GAMES.map((g) => ({
      id: `g-${g.id}`, label: g.title[locale], icon: <GameIcon id={g.id} className="size-8!" />, tone: '', keywords: [...g.keywords, g.title.ro, g.title.en], run: go(gamePath(g.slug)),
    }));
    const pages: Entry[] = [
      { id: 'p-games', label: t('commands.pages.games'), icon: <LayoutGrid />, tone: 'bg-green-500', run: go(GAMES_PATH) },
      { id: 'p-league', label: t('commands.pages.league'), icon: <Trophy />, tone: 'bg-gold-500', keywords: ['liga', 'league'], run: go(LEAGUE_PATH) },
      { id: 'p-quests', label: t('commands.pages.quests'), icon: <Target />, tone: 'bg-purple-500', keywords: ['misiuni', 'poiana', 'album', 'quests', 'meadow'], run: go(QUESTS_PATH) },
      { id: 'p-me', label: t('commands.pages.me'), icon: <Smile />, tone: 'bg-gold-500', keywords: ['profil', 'personaj', 'eu', 'profile', 'character', 'avatar', 'me', 'realizari', 'colectia', 'premii', 'achievements'], run: go(PROFILE_PATH) },
      ...(PLATFORM ? ([
        { id: 'p-account', label: t('commands.pages.account'), icon: <House />, tone: 'bg-blue-500', run: go('/cont') },
        { id: 'p-classes', label: t('commands.pages.classes'), icon: <GraduationCap />, tone: 'bg-blue-500', run: go('/cont/clase') },
        { id: 'p-children', label: t('commands.pages.children'), icon: <Users />, tone: 'bg-blue-500', run: go('/cont/copii') },
        { id: 'p-devices', label: t('commands.pages.devices'), icon: <Laptop />, tone: 'bg-blue-500', run: go('/cont/dispozitive') },
        { id: 'p-plan', label: t('commands.pages.plan'), icon: <Star />, tone: 'bg-blue-500', run: go('/cont/abonament') },
        { id: 'p-security', label: t('commands.pages.security'), icon: <Lock />, tone: 'bg-blue-500', run: go('/cont/securitate') },
        { id: 'p-data', label: t('commands.pages.data'), icon: <FileText />, tone: 'bg-blue-500', run: go('/cont/date') },
      ] as Entry[]) : []),
    ];
    const settings: Entry[] = [
      { id: 's-light', label: t('commands.settings.light'), icon: <Sun />, tone: 'bg-orange-500', run: () => { themeChosen(); set('theme', 'light'); onClose(); } },
      { id: 's-dark', label: t('commands.settings.dark'), icon: <Moon />, tone: 'bg-purple-500', run: () => { themeChosen(); set('theme', 'dark'); onClose(); } },
      { id: 's-system', label: t('commands.settings.system'), icon: <Monitor />, tone: 'bg-blue-500', run: () => { themeChosen(); set('theme', 'system'); onClose(); } },
      { id: 's-ro', label: 'Română', icon: <Globe />, tone: 'bg-green-500', keywords: ['limba', 'language'], run: () => { set('locale', 'ro'); onClose(); } },
      { id: 's-en', label: 'English', icon: <Globe />, tone: 'bg-green-500', keywords: ['limba', 'language'], run: () => { set('locale', 'en'); onClose(); } },
      { id: 's-class', label: t(classroom ? 'commands.settings.classroomOff' : 'commands.settings.classroomOn'), icon: <Shield />, tone: 'bg-blue-500', run: () => { set('classroomMode', !classroom); onClose(); } },
    ];
    return [
      { heading: t('commands.groups.games'), entries: games },
      { heading: t('commands.groups.pages'), entries: pages },
      { heading: t('commands.groups.settings'), entries: settings },
    ];
  }, [t, navigate, onClose, onLeave, set, classroom, locale]);

  return (
    <CommandDialog open={open} onOpenChange={(o) => { if (!o) onClose(); }} title={t('commands.title')} description={t('commands.placeholder')}
      commandProps={{ label: t('commands.title'), filter }}>
      <CommandInput autoFocus placeholder={t('commands.placeholder')} />
      {/* never taller than the screen leaves it: on a phone held sideways the list is short and scrolls (D-154) */}
      <CommandList className="max-h-[min(60dvh,calc(100dvh-13rem),26rem)] max-[19rem]:max-h-[min(60dvh,calc(100dvh-8.5rem))]">
        <CommandEmpty>{t('commands.empty')}</CommandEmpty>
        {groups.map((g) => (
          <CommandGroup key={g.heading} heading={g.heading}>
            {g.entries.map((e) => (
              <CommandItem key={e.id} value={`${e.label} ${e.id}`} keywords={e.keywords} onSelect={e.run} className="max-[19rem]:gap-2 max-[19rem]:px-1.5">
                <span aria-hidden className={cn('grid size-8 max-[19rem]:size-6 shrink-0 place-items-center rounded-lg text-white [&_svg]:size-4', e.tone)}>{e.icon}</span>
                <span className="min-w-0 truncate max-[19rem]:whitespace-normal max-[12rem]:text-small max-[12rem]:leading-tight max-[12rem]:[overflow-wrap:anywhere]">{e.label}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        ))}
      </CommandList>
      <CommandFooter className="max-sm:hidden" move={t('commands.footer.move')} choose={t('commands.footer.choose')} close={t('commands.footer.close')} />
    </CommandDialog>
  );
}
