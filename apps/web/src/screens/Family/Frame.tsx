import { useEffect, useRef, type ReactNode } from 'react';
import { Link } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import { Button, cn } from '@poiana/ui';
import { useLibraryPage } from '@/design/useLibraryPage';
import { useSettings } from '@/platform/settings/settingsStore';
import { Logo } from '@/screens/Landing/Logo';
import { useDocumentTitle } from '@/ui/useDocumentTitle';
import { WHO_WORDS } from './words';
import '@/design/ui.css';

const BACK = '-mr-2 h-auto min-h-11 max-w-full px-2 whitespace-normal';
const ARROW = <ArrowLeft aria-hidden strokeWidth={3} />;

/**
 * A page beside the games, in the library's look: the logo, one way back to the games that is always there, and one
 * thing to do. Its parts scroll with it; nothing is pinned over a form. The adults' pages begin at one height, so going
 * from one to the next, or an answer that adds a line, moves nothing already read; `middle` is for a page of a few keys.
 * Without the way back (`back`) only where the games themselves wait for an answer; a step of a page leads back to that page.
 */
export function Frame({ middle = false, back = true, children }: { middle?: boolean; back?: boolean | (() => void); children: ReactNode }) {
  useLibraryPage({ fluid: true });
  const locale = useSettings((s) => s.locale);
  return (
    <div data-ui className="grid min-h-dvh grid-cols-[minmax(0,1fr)] grid-rows-[auto_1fr] bg-background text-foreground">
      <header className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-3 px-4 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 short:py-1 sm:px-5">
        <Link to="/" className="tap inline-flex min-h-11 min-w-11 items-center rounded-xl"><Logo compact /></Link>
        {typeof back === 'function' ? <Button variant="ghost" size="sm" className={BACK} leading={ARROW} data-pad-back="" onClick={back}>{WHO_WORDS[locale].back}</Button>
          : back && <Button asChild variant="ghost" size="sm" className={BACK} leading={ARROW}><Link to="/jocuri" data-pad-back="">{WHO_WORDS[locale].games}</Link></Button>}
      </header>
      <main id="main" className={cn('grid grid-cols-[minmax(0,1fr)] justify-items-center gap-4 px-[min(1rem,4vw)] pt-2 pb-[max(2rem,env(safe-area-inset-bottom))] short:pb-4 sm:px-5', middle ? 'content-center' : 'content-start sm:pt-8 short:pt-2')}>{children}</main>
    </div>
  );
}

/** The page's heading takes the focus when it comes, so a screen reader starts there and the keyboard goes on into the form. */
export function Title({ children, id, className }: { children: string; id?: string; className?: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useDocumentTitle(`${children} · Poiana`);
  useEffect(() => { ref.current?.focus({ preventScroll: true }); }, []);
  return <h1 id={id} ref={ref} tabIndex={-1} className={cn('text-h2 font-black text-heading outline-none text-balance wrap-break-word min-w-0', className)}>{children}</h1>;
}

/** One card, one thing to do. `back` leads to the page before it. */
export function Sheet({ title, lead, back, backLabel, wide = false, children }: {
  title: string; lead?: ReactNode; back?: string; backLabel?: string; wide?: boolean; children: ReactNode;
}) {
  return (
    <section aria-labelledby="page-title" className={cn('grid w-full grid-cols-[minmax(0,1fr)] gap-5 rounded-3xl border-2 border-border bg-card px-[min(1.25rem,5vw)] py-6 short:py-4 sm:px-8 sm:py-8', wide ? 'max-w-xl' : 'max-w-md')}>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-2">
        <div className="flex min-w-0 items-start gap-1 max-[19rem]:flex-col">
          {back && (
            <Link to={back} aria-label={backLabel} title={backLabel} data-pad-back="" className="-ml-3 -mt-1.5 grid size-11 shrink-0 place-items-center rounded-xl text-muted-foreground tap hover:bg-muted [&_svg]:size-6 [&_svg]:stroke-[3]">
              <ArrowLeft aria-hidden />
            </Link>
          )}
          <Title id="page-title">{title}</Title>
        </div>
        {lead && <div className="grid grid-cols-[minmax(0,1fr)] gap-2 text-small text-muted-foreground text-pretty">{lead}</div>}
      </div>
      {children}
    </section>
  );
}
