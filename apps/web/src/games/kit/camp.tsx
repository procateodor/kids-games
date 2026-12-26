import type { ReactNode, RefObject } from 'react';
import { Check, Coins, Droplet, Lock, Sparkles } from 'lucide-react';
import { Button, SegmentedControl, SegmentedControlItem, cn, formatCount } from '@poiana/ui';

/*
 * What the camps of the large games share (D-269): the purse, the tabs, a row of a list, the key that pays and the small
 * line under a name. Each camp had its own: a price stood on its key, beside it or loose under the picture, the tabs of
 * one broke into two rows on a phone, and what is still shut was faded to four different greys.
 */

/** What a camp is paid with: raindrops, coins, or a talent's points. */
export type Money = 'drops' | 'coins' | 'points';
const MONEY: Record<Money, { sign: ReactNode; purse: string }> = {
  drops: { sign: <Droplet aria-hidden className="fill-current" />, purse: 'bg-info-soft text-info-text' },
  coins: { sign: <Coins aria-hidden />, purse: 'bg-warning-soft text-warning-text' },
  points: { sign: <Sparkles aria-hidden />, purse: 'bg-super-soft text-purple-700 dark:text-purple-200' },
};

/** What the child has to spend, with its sign. */
export const Purse = ({ of, children }: { of: Money; children: ReactNode }) => (
  <span data-purse={of} className={cn('inline-flex items-center gap-1.5 justify-self-start rounded-full px-3 py-1 text-small font-extrabold tabular-nums [&_svg]:size-4', MONEY[of].purse)}>{MONEY[of].sign} {children}</span>
);

/** A row of a camp's list, and how it looks when it is in use, bought for good, or not open yet. */
export const ROW = 'flex items-center gap-3 rounded-2xl border-2 border-border bg-card p-3';
export const ROW_ON = 'border-blue-300 bg-info-soft';
export const ROW_GOT = 'border-green-500 bg-success-soft';
export const ROW_SHUT = 'bg-muted';
/** The picture of what is not open yet. */
export const ART_SHUT = 'opacity-45 grayscale';

/** The camp's screens, side by side in one row on a phone too: the names close up as far as they must. */
export function CampTabs<T extends string>({ value, onPick, label, tabs }: { value: NoInfer<T>; onPick(id: NoInfer<T>): void; label: string; tabs: readonly (readonly [T, ReactNode])[] }) {
  const many = tabs.length > 3;
  return (
    <SegmentedControl size="lg" block className="flex-wrap" value={value} onValueChange={(v) => { if (v) onPick(v as T); }} aria-label={label}>
      {tabs.map(([id, name]) => <SegmentedControlItem key={id} value={id} className={cn('min-w-11 flex-auto', many ? 'px-0.5 text-caption max-[389px]:tracking-tighter sm:px-1 sm:text-small' : 'px-1 text-small')}>{name}</SegmentedControlItem>)}
    </SegmentedControl>
  );
}

const NOTE = {
  shut: { sign: <Lock aria-hidden />, text: 'text-muted-foreground' },
  on: { sign: <Check aria-hidden />, text: 'text-info-text' },
  got: { sign: <Check aria-hidden />, text: 'text-success-text' },
};
/** The small line under a name: it is not open yet, it is in use, or it is the child's. */
export const Note = ({ is, children }: { is: keyof typeof NOTE; children: ReactNode }) => (
  <p className={cn('mt-0.5 flex items-start gap-1 text-caption font-extrabold [&_svg]:mt-0.5 [&_svg]:size-3.5 [&_svg]:shrink-0 [&_svg]:stroke-[3]', NOTE[is].text)}>{NOTE[is].sign}<span className="min-w-0">{children}</span></p>
);

/** With the reader's text twice as large, on a phone: a key's words wrap and the key grows. */
export const WRAPS = 'max-[19rem]:h-auto max-[19rem]:min-h-10 max-[19rem]:max-w-full max-[19rem]:shrink max-[19rem]:px-3 max-[19rem]:py-2 max-[19rem]:whitespace-normal';

/**
 * The key that pays, at the end of its row: the price with its sign (after what it does, where the row does not say it),
 * pale while there is not enough, with what is still missing under it.
 */
export function Pay({ of, price, have, label, verb, shut = false, missing, onPay }: {
  of: Money; price: number; have: number; label: string; verb?: string; /** Not for sale yet, whatever there is to spend. */ shut?: boolean; missing?: (n: number) => string; onPay(): void;
}) {
  const short = price > have;
  return (
    <div className="ml-auto grid shrink-0 justify-items-end gap-1 max-[19rem]:shrink max-[19rem]:grid-cols-[minmax(0,1fr)]">
      <Button type="button" size="sm" className={WRAPS} variant={short || shut ? 'neutral' : 'primary'} disabled={short || shut} aria-label={label} leading={MONEY[of].sign} onClick={onPay}>
        {verb && <>{verb} · </>}<span className="tabular-nums">{formatCount(price)}</span>
      </Button>
      {short && !shut && missing && <p className="text-right text-caption font-bold text-muted-foreground">{missing(price - have)}</p>}
    </div>
  );
}

/** One press buys once: a double tap, or a key held down, does not pay for the next tier as well. */
export interface Press { key: string; at: number }
export function once(last: RefObject<Press>, key: string, buy: () => void): void {
  const at = performance.now();
  const again = last.current.key === key && at - last.current.at < 500;
  last.current = { key, at };
  if (!again) buy();
}
