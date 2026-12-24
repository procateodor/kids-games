import * as React from 'react';
import { Tabs as TabsPrimitive } from 'radix-ui';
import { motion, useReducedMotionConfig } from 'motion/react';
import { cn } from '../../lib/cn';

/**
 * Tabs (D-125), in two looks: `pill` (a segmented control: a raised chip slides between options on a grey track) and
 * `underline` (a thick blue bar slides under the active tab). Triggers take an icon and a count. Arrow keys move
 * between tabs (Radix); the indicator glides with a spring and jumps when motion is reduced.
 */
type TabsLook = 'pill' | 'underline';
interface TabsCtx { look: TabsLook; value: string | undefined; id: string; block: boolean }
const TabsContext = React.createContext<TabsCtx>({ look: 'pill', value: undefined, id: 'tabs', block: false });

export interface TabsProps extends React.ComponentPropsWithoutRef<typeof TabsPrimitive.Root> {
  look?: TabsLook;
  /** Stretch the list to the full width, tabs sharing it equally. */
  block?: boolean;
}

export const Tabs = React.forwardRef<HTMLDivElement, TabsProps>(function Tabs(
  { look = 'pill', block = false, value: valueProp, defaultValue, onValueChange, className, ...props },
  ref,
) {
  const id = React.useId();
  const [inner, setInner] = React.useState(defaultValue);
  const value = valueProp ?? inner;
  const ctx = React.useMemo(() => ({ look, value, id, block }), [look, value, id, block]);
  return (
    <TabsContext.Provider value={ctx}>
      <TabsPrimitive.Root ref={ref} data-slot="tabs" data-look={look} value={value ?? ''}
        onValueChange={(v) => { setInner(v); onValueChange?.(v); }}
        className={cn('grid gap-4', className)} {...props} />
    </TabsContext.Provider>
  );
});

export const TabsList = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<typeof TabsPrimitive.List>>(function TabsList({ className, ...props }, ref) {
  const { look, block } = React.useContext(TabsContext);
  return (
    <TabsPrimitive.List ref={ref} data-slot="tabs-list"
      className={cn(
        // a row wider than the screen scrolls sideways instead of stretching the page
        'min-w-0 max-w-full overflow-x-auto [scrollbar-width:none]',
        // the rule is an inset shadow (a border would need the triggers to overhang it, and the scrolling row clips that)
        look === 'pill' ? 'inline-flex gap-1 rounded-2xl bg-muted p-1' : 'flex gap-2 shadow-[inset_0_-2px_0_var(--border)]',
        block ? 'flex w-full [&>*]:flex-1' : 'w-fit',
        className,
      )}
      {...props} />
  );
});

export interface TabsTriggerProps extends React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger> {
  /** An icon before the label. */
  icon?: React.ReactNode;
  /** A count after the label (new items, unread). */
  count?: number;
}

export const TabsTrigger = React.forwardRef<HTMLButtonElement, TabsTriggerProps>(function TabsTrigger(
  { className, icon, count, value, children, ...props },
  ref,
) {
  const { look, value: current, id } = React.useContext(TabsContext);
  const reduce = useReducedMotionConfig();
  const active = current === value;
  return (
    <TabsPrimitive.Trigger ref={ref} value={value} data-slot="tabs-trigger"
      className={cn(
        'group relative inline-flex min-h-11 select-none items-center justify-center gap-2 whitespace-nowrap px-4 text-button font-extrabold uppercase tracking-[0.06em] transition-colors duration-150',
        'text-muted-foreground hover:text-foreground data-[state=active]:text-heading data-[state=active]:[&_svg]:text-link disabled:pointer-events-none disabled:text-disabled-foreground',
        '[&_svg]:size-5 [&_svg]:shrink-0',
        look === 'pill' ? 'rounded-xl' : 'h-12 rounded-t-xl',
        className,
      )}
      {...props}>
      {active && (
        <motion.span layoutId={`${id}-indicator`} aria-hidden data-slot="tabs-indicator"
          transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 520, damping: 38 }}
          // pill: raised in both themes (in dark the card is darker than the tray, so the chip takes a lighter night step)
          className={look === 'pill'
            ? 'absolute inset-0 rounded-xl border-2 border-border bg-card shadow-[0_2px_0_var(--card-edge)] dark:bg-night-600 dark:border-night-400'
            : 'absolute inset-x-2 bottom-0 h-1 rounded-full bg-link'} />
      )}
      <span className="relative flex items-center gap-2">
        {icon}
        {children}
        {count !== undefined && (
          <span data-slot="tabs-count"
            className="grid h-5 min-w-5 place-items-center rounded-full bg-track px-1.5 text-[0.6875rem] font-black tracking-normal text-foreground group-data-[state=active]:bg-heading group-data-[state=active]:text-background">
            {count}
          </span>
        )}
      </span>
    </TabsPrimitive.Trigger>
  );
});

export const TabsContent = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<typeof TabsPrimitive.Content>>(function TabsContent({ className, ...props }, ref) {
  return (
    <TabsPrimitive.Content ref={ref} data-slot="tabs-content"
      className={cn('data-[state=active]:animate-in data-[state=active]:fade-in-0 data-[state=active]:slide-in-from-bottom-1 data-[state=active]:duration-200', className)}
      {...props} />
  );
});
