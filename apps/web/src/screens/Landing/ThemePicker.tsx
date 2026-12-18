import { useTranslation } from 'react-i18next';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, THEMES, isThemeId } from '@poiana/ui';
import { useSettings } from '@/platform/settings/settingsStore';
import { Swatches } from './Swatches';

/*
 * In its own chunk (D-127 budgets): the select brings Radix's pop-up machinery, which the first screen does not need;
 * Landing.tsx shows a still copy of the button until it arrives.
 */
/** The brand theme (D-126): a select with each theme's colours; on a phone the button shows only the dots. */
export default function ThemePicker() {
  const { t } = useTranslation('shell');
  const set = useSettings((s) => s.set);
  const brand = useSettings((s) => s.brand);
  return (
    <Select value={isThemeId(brand) ? brand : 'poiana'} onValueChange={(v) => { if (isThemeId(v)) set('brand', v); }}>
      <SelectTrigger size="sm" aria-label={t('welcome.themePicker')} className="w-auto min-w-0 max-sm:[&_[data-name]]:sr-only">
        <SelectValue />
      </SelectTrigger>
      <SelectContent align="end">
        {THEMES.map((th) => (
          <SelectItem key={th.id} value={th.id} icon={<Swatches colors={th.swatches} />}><span data-name>{th.name}</span></SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
