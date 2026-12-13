import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import clsx from 'clsx';
import css from './DataTable.module.css';

type DataAttributes = { [data: `data-${string}`]: string | undefined };

export interface DataTableColumn<T> {
  id: string;
  header: ReactNode;
  /** The header is read by screen readers only (an actions column). */
  hiddenHeader?: boolean;
  /** The cell names its row (`<th scope="row">`), as a switch's name does. */
  rowHeader?: boolean;
  /** A column of counts: end-aligned, tabular figures (header and cells). */
  numeric?: boolean;
  cell(row: T): ReactNode;
}

/** What a row may carry: test ids and state markers, and an `id` to scroll to. */
export type DataTableRowProps = DataAttributes & { id?: string };

export interface DataTableProps<T> extends DataAttributes {
  /** Names the table and its scroll region for screen readers; shown only as `caption` when one is given. */
  label: string;
  /** A visible caption above the table. */
  caption?: ReactNode;
  columns?: DataTableColumn<T>[];
  rows?: readonly T[];
  rowKey?(row: T): string;
  /** Test ids and state markers per row (`data-testid`, `data-on`), and an `id`. */
  rowProps?(row: T): DataTableRowProps;
  /** `top` for rows with long, wrapping cells (the back office); `middle` keeps a row's buttons level with its words. */
  verticalAlign?: 'top' | 'middle';
  /** Instead of `columns` and `rows`: the table's own `<thead>` and `<tbody>`, styled the same. */
  children?: ReactNode;
  className?: string;
}

/**
 * One table for the adult pages (account, school, back office, doc 22) and the level tables (LevelTable): paper, a
 * header row in the label type, a hairline under every row, start-aligned cells (`numeric` columns end-aligned). On a
 * narrow screen the table scrolls sideways inside its wrapper, which then becomes a named region that takes keyboard
 * focus, so the hidden columns can be reached without a pointer.
 */
export function DataTable<T>({ label, caption, columns, rows, rowKey, rowProps, verticalAlign = 'middle', children, className, ...rest }: DataTableProps<T>) {
  const scroller = useRef<HTMLDivElement>(null);
  const [scrollable, setScrollable] = useState(false);
  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const measure = () => setScrollable(el.scrollWidth > el.clientWidth + 1);
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={scroller} className={clsx(css.scroller, className)}
      {...(scrollable ? { role: 'region', 'aria-label': label, tabIndex: 0 } : {})}>
      <table className={css.table} data-valign={verticalAlign} aria-label={caption ? undefined : label} {...rest}>
        {caption && <caption className={css.caption}>{caption}</caption>}
        {columns && rows ? (
          <>
            <thead>
              <tr>
                {columns.map((c) => (
                  <th key={c.id} scope="col" className={c.numeric ? css.numeric : undefined}>
                    {c.hiddenHeader ? <span className="visually-hidden">{c.header}</span> : c.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={rowKey ? rowKey(row) : i} {...rowProps?.(row)}>
                  {columns.map((c) => (c.rowHeader
                    ? <th key={c.id} scope="row" className={c.numeric ? css.numeric : undefined}>{c.cell(row)}</th>
                    : <td key={c.id} className={c.numeric ? css.numeric : undefined}>{c.cell(row)}</td>))}
                </tr>
              ))}
            </tbody>
          </>
        ) : children}
      </table>
    </div>
  );
}
