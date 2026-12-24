import { useEffect, useRef, type ReactNode } from 'react';
import { Button, Character, type Pose } from '@poiana/ui';
import { useLibraryPage } from '@/design/useLibraryPage';
import { Logo } from '@/screens/Landing/Logo';

/** The app's front page, where the logo leads (the build's base: GitHub Pages serves it under /kids-games/). */
const HOME = import.meta.env.BASE_URL;

export interface ProblemAction { label: string; onAction: () => void; primary?: boolean; icon?: ReactNode }

/**
 * A page that could not be shown (D-176, owner's note: „update this page to the new app style”): a crash or an address
 * that leads nowhere, in the library's look like the games pages. The logo at the top (a way home), then one card in
 * the middle of the screen: Martinel in a pose that tells what happened, one sentence as the page's heading, a line
 * that says what to do, and the keys. Never red, never a code number. The heading takes focus so a screen reader
 * starts there; a crash also says it as an alert. It needs nothing but the library, so it still draws when the page
 * that failed was the games frame itself.
 */
export function ProblemPage({ title, lead, pose, alert = false, actions }: {
  title: string; lead: string; pose: Pose; alert?: boolean; actions: ProblemAction[];
}) {
  useLibraryPage({ fluid: true });
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, []);
  return (
    <div data-ui className="grid min-h-dvh grid-rows-[auto_1fr] bg-background text-foreground">
      <header className="mx-auto flex h-[calc(4rem+env(safe-area-inset-top))] w-full max-w-6xl items-center px-4 pt-[env(safe-area-inset-top)] sm:px-5">
        {/* a plain link, not the router's: after a crash the app's state may be what broke */}
        <a href={HOME} className="inline-flex min-h-11 items-center rounded-xl">
          <Logo />
        </a>
      </header>
      <main className="grid grid-cols-[minmax(0,1fr)] place-items-center px-4 py-8 pb-[max(2rem,env(safe-area-inset-bottom))]">
        <section role={alert ? 'alert' : undefined} aria-labelledby="problem-title"
          className="grid w-full max-w-md grid-cols-[minmax(0,1fr)] justify-items-center gap-3 rounded-3xl border-2 border-border bg-card px-6 max-[19rem]:px-3 pt-4 pb-8 text-center short:max-w-2xl short:grid-cols-[auto_minmax(0,1fr)] short:items-center short:justify-items-start short:gap-x-6 short:py-5 short:text-left sm:px-10">
          <Character who="martinel" pose={pose} size={160} motion={false} className="h-auto w-36 max-w-full short:row-span-3 short:w-28 sm:w-40" />
          <h1 id="problem-title" ref={heading} tabIndex={-1} className="text-h2 font-black text-heading outline-none text-balance">{title}</h1>
          <p className="max-w-sm text-body text-muted-foreground text-pretty">{lead}</p>
          <div className="mt-3 flex w-full flex-wrap justify-center gap-3 short:mt-1 short:justify-start [&>*]:min-w-0 [&>*]:flex-[1_1_12rem]">
            {actions.map((a) => (
              <Button key={a.label} variant={a.primary ? 'primary' : 'quiet'} leading={a.icon} onClick={a.onAction}>{a.label}</Button>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
