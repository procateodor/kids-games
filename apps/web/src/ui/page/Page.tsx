import type { ReactNode } from 'react';
import clsx from 'clsx';
import { SkyCap, type CapVariant } from '../scenery/SkyCap';
import css from './Page.module.css';

/*
 * The page scaffold of every shell screen (D-102, app plan §1.3): the sky cap under the transparent header with the
 * overline, the title (the page's h1, in `scene-text` with the landing headline's soft shadow), an optional lead and
 * actions on the sky, then the page body on the page surface, at most 1320 px wide (1680 on screens of 1600 px or
 * more) and clear of notches. The body carries the landing's vertical rhythm (--_sy between sections, --_sgap
 * between a heading and its content).
 */
export interface PageProps {
  scene?: CapVariant;
  overline?: ReactNode;
  title: ReactNode;
  lead?: ReactNode;
  /** Buttons on the sky; a quiet button there turns to glass, the focus ring to the scene ring. */
  actions?: ReactNode;
  /** The screen's own picture on the cap's hills (mascots over the hedge, a signpost). Decorative. */
  decor?: ReactNode;
  /** Extra content on the cap under the title (a glass plate such as „Continuă”). */
  aside?: ReactNode;
  titleId?: string;
  className?: string;
  children?: ReactNode;
}

export function Page({ scene = 'library', overline, title, lead, actions, decor, aside, titleId, className, children }: PageProps) {
  return (
    <div className={clsx(css.page, className)}>
      <SkyCap variant={scene} decor={decor}>
        <div className={css.head}>
          <div className={css.words}>
            {overline && <p className={css.overline}>{overline}</p>}
            <h1 id={titleId} className={css.title}>{title}</h1>
            {lead && <p className={css.lead}>{lead}</p>}
            {actions && <div className={css.actions}>{actions}</div>}
          </div>
          {aside && <div className={css.aside}>{aside}</div>}
        </div>
      </SkyCap>
      <div className={css.body}>{children}</div>
    </div>
  );
}

/**
 * A section label: the word between two short strokes that fade out (the landing's overline). `tone` picks the ink:
 * `page` on the page surface, `scene` on a cap or band.
 */
export function Overline({ children, tone = 'page', as: Tag = 'p', className }: { children: ReactNode; tone?: 'page' | 'scene'; as?: 'p' | 'span' | 'h2'; className?: string }) {
  return <Tag className={clsx(css.eyebrow, tone === 'scene' && css.eyebrowScene, className)}>{children}</Tag>;
}

/** A body section in the page rhythm: an optional overline, a heading (h2) and a lead, then the content. */
export function Section({ overline, title, lead, align = 'start', id, className, children }: {
  overline?: ReactNode; title?: ReactNode; lead?: ReactNode; align?: 'start' | 'center'; id?: string; className?: string; children: ReactNode;
}) {
  const head = overline || title || lead;
  return (
    <section className={clsx(css.section, className)} aria-labelledby={title && id ? `${id}-t` : undefined} id={id}>
      {head && (
        <div className={clsx(css.sectionHead, align === 'center' && css.center)}>
          {overline && <Overline>{overline}</Overline>}
          {title && <h2 id={id ? `${id}-t` : undefined} className={css.h2}>{title}</h2>}
          {lead && <p className={css.sectionLead}>{lead}</p>}
        </div>
      )}
      {children}
    </section>
  );
}
