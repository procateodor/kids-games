import type { ReactNode } from 'react';
import { Icon, type IconName } from './icons/Icon';
import css from './SettingsSection.module.css';

/**
 * One group of a settings panel (D-108), the plain grouped-list shape: a short heading with a small glyph, then one
 * white card holding its rows, separated by hairlines (no icon tiles, no boxes inside boxes). Each child is a row: a
 * Switch, a SegmentedControl (`material="inset"`), a Slider, a TextField, a full-width Button, an InfoList, a note.
 * `footer`: a quiet line under the card (what the group's settings apply to).
 */
export function SettingsSection({ id, icon, title, footer, children, className }: {
  id: string; icon?: IconName; title: string; footer?: ReactNode; children: ReactNode; className?: string;
}) {
  return (
    <section aria-labelledby={id} className={className ? `${css.section} ${className}` : css.section}>
      <h3 id={id} className={css.title}>{icon && <span className={css.glyph} aria-hidden="true"><Icon name={icon} size={22} /></span>}{title}</h3>
      <div className={css.card}>{children}</div>
      {footer && <p className={css.footer}>{footer}</p>}
    </section>
  );
}

/** Label and value pairs in a settings group (the version, the offline state): a quiet definition list. */
export function InfoList({ items }: { items: Array<{ label: string; value: ReactNode }> }) {
  return (
    <dl className={css.info}>
      {items.map((i) => <div key={i.label}><dt>{i.label}</dt><dd>{i.value}</dd></div>)}
    </dl>
  );
}

/** A short paragraph inside a settings card (privacy, the iPhone note). */
export function SettingsNote({ children }: { children: ReactNode }) {
  return <p className={css.note}>{children}</p>;
}
