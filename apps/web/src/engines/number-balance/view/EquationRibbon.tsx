import { useAnchor } from '@/engine-kit/anchors/AnchorRegistry';
import type { RibbonSign, Term } from '../logic/expression';
import { RIBBON } from './geometry';
import { ScaleGlyph } from './art';
import glass from '@/ui/scenery/glass.module.css';
import css from './Scene.module.css';

function Terms({ terms, side }: { terms: Term[]; side: 'left' | 'right' }) {
  return (
    <span className={css.terms} data-testid={`ribbon-${side}`}>
      {terms.map((t, i) => (
        <span key={i} className={css.termWrap}>
          {i > 0 && <span className={css.plus}>+</span>}
          {t.kind === 'number' ? <span className={css.term}>{t.value}</span>
            : t.kind === 'unknown' ? <span className={css.term} data-unknown>?</span>
              : <span className={css.placeholder} data-placeholder />}
        </span>
      ))}
    </span>
  );
}

/** The ribbon above the scale (doc 07 §6): terms, never totals; the sign changes only when the beam rests. */
export function EquationRibbon({ left, right, sign, text }: { left: Term[]; right: Term[]; sign: RibbonSign; text: string }) {
  const anchor = useAnchor('equation');
  const tilt = sign === 'tilt-left' ? -12 : sign === 'tilt-right' ? 12 : 0;
  return (
    <div ref={anchor} className={`${css.ribbon} ${glass.glass} ${glass.plate}`} role="img" aria-label={text} data-testid="ribbon" data-sign={sign}
      style={{ left: RIBBON.x, top: RIBBON.y, width: RIBBON.w, height: RIBBON.h }}>
      <Terms terms={left} side="left" />
      <span className={css.sign} data-el="sign">
        {sign === '=' ? <span className={css.equals}>=</span>
          : sign === '<' || sign === '>' ? <span className={css.compare}>{sign}</span>
            : <span className={css.glyph}><ScaleGlyph tilt={tilt} /></span>}
      </span>
      <Terms terms={right} side="right" />
    </div>
  );
}

/** Plain text of a ribbon, for its accessible name. */
export function ribbonText(left: Term[], right: Term[], sign: RibbonSign, words: { unknown: string; blank: string; pending: string }): string {
  const side = (ts: Term[]) => ts.map((t) => (t.kind === 'number' ? String(t.value) : t.kind === 'unknown' ? words.unknown : words.blank)).join(' + ');
  const s = sign === '=' || sign === '<' || sign === '>' ? sign : words.pending;
  return `${side(left)} ${s} ${side(right)}`;
}
