import { useEffect, useRef, useState } from 'react';
import { Heart, X } from 'lucide-react';
import { Button, GemIcon, cn, formatCount } from '@poiana/ui';
import { SHELL_STRINGS } from '@/games/kit/strings';
import type { Locale } from '@poiana/shared';
import type { ProfileStrings } from './strings';

/** A tap this soon after the one before it is the same nervous finger, not an answer: however long it goes on tapping. */
const CALM_MS = 500;
/** A question left unanswered goes away by itself, so a tap much later asks again (as in the boosts' shop). */
const ASK_MS = 5000;

/**
 * At the feet of the character while it tries on something for gems: what it is, the way to take it off, and the price
 * as a key. The first tap asks, the second buys, as in the boosts' shop (D-174). Short of gems it says how many are
 * missing, and nothing else. The box keeps its size through all of it.
 */
export function TryOn({ name, price, gems, note, locale, s, saving, onSave, onBuy, onOff }: { name: string; price: number; gems: number; /** Said until the next try: it could not be kept. */ note?: string | undefined; locale: Locale; s: ProfileStrings; /** A long wish the child has not the gems for yet: whether it is the one saved for, and the key that says so. */ saving?: boolean | undefined; onSave?: (() => void) | undefined; onBuy(): void; onOff(): void }) {
  const count = SHELL_STRINGS[locale].shop.price;
  const [asked, setAsked] = useState(false);
  const tappedAt = useRef(-Infinity);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const short = price - gems;
  const tap = () => {
    if (short > 0) return;
    const now = performance.now();
    const calm = now - tappedAt.current >= CALM_MS;
    tappedAt.current = now;
    window.clearTimeout(timer.current);
    if (asked && calm) { setAsked(false); onBuy(); return; }
    setAsked(true);
    timer.current = window.setTimeout(() => setAsked(false), ASK_MS);
  };
  const line = short > 0 ? (onSave ? (saving ? s.wish.saved : s.have({ have: gems, of: price })) : s.short(short)) : asked ? s.sure : note;
  return (
    <div data-try-on="" className="flex w-full max-w-md items-center gap-2 rounded-2xl border-2 border-purple-500 bg-card p-1.5 short:max-[45rem]:flex-wrap short:max-[45rem]:justify-between short:max-[45rem]:gap-y-1 max-[19rem]:flex-wrap max-[19rem]:gap-1 max-[19rem]:p-1.5">
      <Button variant="neutral" size="icon" className="bg-card max-[19rem]:size-[52px]" aria-label={s.takeOff} title={s.takeOff} data-take-off="" onClick={onOff}><X aria-hidden /></Button>
      <p aria-live="polite" className="min-w-0 flex-1 text-center text-small leading-tight font-black text-balance text-heading short:text-[0.75rem] short:leading-[1.1] short:max-[45rem]:order-first short:max-[45rem]:basis-full max-[19rem]:order-first max-[19rem]:basis-full max-[19rem]:text-[0.75rem]">
        <span className="sr-only">{s.trying(name, count(price))} </span>
        <span className="line-clamp-3">{line ?? name}</span>
      </p>
      {short > 0 && onSave ? (
        <Button variant={saving ? 'super' : 'secondary'} size="icon" data-save="" aria-pressed={!!saving} aria-label={s.wish.save} title={s.wish.save} className="max-[19rem]:size-[52px]" onClick={onSave}><Heart aria-hidden className={cn(saving && 'fill-current')} /></Button>
      ) : <Button variant={asked && short <= 0 ? 'primary' : 'secondary'} data-buy="" aria-disabled={short > 0 || undefined} aria-label={short > 0 ? `${count(price)}. ${s.short(short)}` : asked ? s.sure : s.buy(count(price))}
        className={cn('min-w-20 gap-1 px-3 tabular-nums max-[19rem]:min-w-0 max-[19rem]:px-1 max-[19rem]:min-h-[52px]! max-[19rem]:py-0 max-[19rem]:flex-1 max-[19rem]:text-body', short > 0 && 'opacity-55 grayscale')} onClick={tap}>
        <GemIcon aria-hidden />{formatCount(price, locale)}
      </Button>}
    </div>
  );
}
