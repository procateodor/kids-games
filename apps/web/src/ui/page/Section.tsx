import type { CSSProperties, HTMLAttributes, ReactNode, Ref } from 'react';
import clsx from 'clsx';
import { Icon, type IconName } from '../icons/Icon';
import css from './Page.module.css';

/*
 * The page's section parts (D-102): the overline and the body section with its head. Apart from Page.tsx so that the
 * landing, which is loaded up front and has no sky cap, does not pull the cap's code and styles in with them.
 */
export type OverlineTone = 'page' | 'scene' | 'glass';

export interface OverlineProps {
  children: ReactNode;
  /**
   * `page` (default): on the page surface, in the link colour or the `ink`/`tint` pair. `scene`: on a painted band or
   * cap, in `scene-text`, flat (no shadow: the landing's bands). `glass`: a frosted chip over a scene, no strokes, the
   * icon in a sun disc (the landing hero's kicker).
   */
  tone?: OverlineTone;
  /** Page tone: the section's palette pair, as variable names: `ink` by day (e.g. '--violet-700'), `tint` at night
   * ('--violet-100'). In the contrast theme the word turns black and the strokes keep the ink. */
  ink?: string;
  tint?: string;
  /** An icon before the word (decorative). */
  icon?: IconName;
  as?: 'p' | 'span' | 'h2';
  className?: string;
}

/** A section label: the word between two short strokes that fade out (the landing's overline), or a glass chip. */
export function Overline({ children, tone = 'page', ink, tint, icon, as: Tag = 'p', className }: OverlineProps) {
  const inked = tone === 'page' && ink;
  const style = inked ? { '--_ink': `var(${ink})`, ...(tint ? { '--_tint': `var(${tint})` } : null) } as CSSProperties : undefined;
  return (
    <Tag className={clsx(css.eyebrow, tone === 'scene' && css.eyebrowScene, tone === 'glass' && css.glass, inked && css.inked, className)} style={style}>
      {icon && <Icon name={icon} size={18} />}{children}
    </Tag>
  );
}

export interface SectionProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  overline?: ReactNode;
  title?: ReactNode;
  lead?: ReactNode;
  align?: 'start' | 'center';
  /** `lg`: the landing's head: the title at the top heading size, a larger lead, longer overline strokes (none on phones). */
  size?: 'md' | 'lg';
  /** `scene`: on a painted band (the landing's sticker parade): the title and the overline in `scene-text`. */
  tone?: 'page' | 'scene';
  /** The overline's palette pair (see Overline). */
  ink?: string;
  tint?: string;
  /** The heading's id (it names the section); default `${id}-t` when the section has an id. */
  titleId?: string;
  /** An extra class on the head (the landing reveals it on scroll). */
  headClassName?: string;
  ref?: Ref<HTMLElement>;
  children: ReactNode;
}

/** A body section in the page rhythm: an optional overline, a heading (h2) and a lead, then the content. */
export function Section({ overline, title, lead, align = 'start', size = 'md', tone = 'page', ink, tint, id, titleId, className, headClassName, ref, children, ...rest }: SectionProps) {
  const head = overline || title || lead;
  const tid = title ? titleId ?? (id ? `${id}-t` : undefined) : undefined;
  return (
    <section ref={ref} className={clsx(css.section, className)} aria-labelledby={tid} id={id} {...rest}>
      {head && (
        <header className={clsx(css.sectionHead, align === 'center' && css.center, size === 'lg' && css.lg, tone === 'scene' && css.onScene, headClassName)}>
          {overline && <Overline tone={tone} ink={ink} tint={tint}>{overline}</Overline>}
          {title && <h2 id={tid} className={css.h2}>{title}</h2>}
          {lead && <p className={css.sectionLead}>{lead}</p>}
        </header>
      )}
      {children}
    </section>
  );
}
