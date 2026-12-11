import { useTranslation } from 'react-i18next';
import { Menu } from '../overlays/Menu';

/** The signed-in adult's menu, inside the adult area only (doc 22 §7): never on a surface a child uses. */
export function AccountMenu({ name, onAction }: { name: string; onAction: (id: 'home' | 'security' | 'signOut') => void }) {
  const { t } = useTranslation('account');
  return (
    <Menu label={name} ariaLabel={t('menu.label', { name })} icon="settings"
      items={[{ id: 'home', label: t('menu.home') }, { id: 'security', label: t('menu.security') }, { id: 'signOut', label: t('menu.signOut') }]}
      onAction={(id) => onAction(id as 'home' | 'security' | 'signOut')} />
  );
}
