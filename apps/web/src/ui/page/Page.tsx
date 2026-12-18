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
  /** How the words and the aside line up on the cap: on their foot (default) or centred (D-122). */
  align?: 'end' | 'center';
  titleId?: string;
  className?: string;
  children?: ReactNode;
}

export function Page({ scene = 'library', overline, title, lead, actions, decor, aside, align = 'end', titleId, className, children }: PageProps) {
  return (
    <div className={clsx(css.page, className)}>
      <SkyCap variant={scene} decor={decor}>
        <div className={css.head} data-align={align}>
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

// The section parts live in their own module, so the landing (eagerly loaded) uses them without the sky cap.
export { Overline, Section, type OverlineProps, type OverlineTone, type SectionProps } from './Section';
