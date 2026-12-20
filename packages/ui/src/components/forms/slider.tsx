import * as React from 'react';
import { Slider as SliderPrimitive } from 'radix-ui';
import { cn } from '../../lib/cn';
import { useFieldControl } from './field';

export interface SliderProps extends Omit<React.ComponentPropsWithoutRef<typeof SliderPrimitive.Root>, 'children'> {
  /** When the value bubble shows over the knob: always, only while it is touched / focused / hovered, or never. */
  showValue?: 'always' | 'active' | 'never';
  /** Shapes the number in the bubble and for screen readers (e.g. „8 min”). */
  formatValue?: (value: number) => string;
  /** One name per knob (a range has two: „Minimum”, „Maximum”). */
  thumbLabels?: string[];
  /** Small labelled ticks under the track. */
  marks?: Array<{ value: number; label?: React.ReactNode }>;
  size?: 'md' | 'lg';
  invalid?: boolean;
}

/**
 * A slider (D-125, Radix Slider): one value or a range (pass two values). A thick rounded track, a blue fill, chunky
 * knobs with a 3D foot and a value bubble that pops up while you drag. Disabled is flat grey.
 */
export const Slider = React.forwardRef<HTMLSpanElement, SliderProps>(function Slider(
  {
    className, showValue = 'active', formatValue = String, thumbLabels, marks, size = 'md', invalid, disabled, value, defaultValue, onValueChange, min = 0, max = 100,
    'aria-describedby': describedBy, ...props
  },
  ref,
) {
  const field = useFieldControl({ disabled, invalid, 'aria-describedby': describedBy }, { labelledBy: true });
  const [inner, setInner] = React.useState<number[]>(defaultValue ?? [min]);
  const current = value ?? inner;
  const [dragging, setDragging] = React.useState(false);
  const lg = size === 'lg';
  return (
    <div data-slot="slider-container" className={cn('grid gap-2', showValue === 'always' && 'pt-9', className)}>
      <SliderPrimitive.Root
        ref={ref}
        data-slot="slider"
        min={min}
        max={max}
        value={value}
        defaultValue={defaultValue}
        disabled={field.disabled}
        onValueChange={(v) => {
          if (value === undefined) setInner(v);
          onValueChange?.(v);
        }}
        onPointerDown={() => setDragging(true)}
        onPointerUp={() => setDragging(false)}
        onLostPointerCapture={() => setDragging(false)}
        className={cn('group/slider relative flex w-full touch-none select-none items-center data-[disabled]:cursor-not-allowed', lg ? 'h-11' : 'h-9')}
        {...props}
      >
        <SliderPrimitive.Track
          className={cn(
            'relative grow overflow-hidden rounded-full bg-track shadow-[inset_0_3px_0_rgb(0_0_0/0.08)] group-data-[disabled]/slider:bg-disabled group-data-[disabled]/slider:shadow-none',
            lg ? 'h-5' : 'h-4',
          )}
        >
          <SliderPrimitive.Range
            className={cn(
              'absolute h-full rounded-full shadow-[inset_0_-3px_0_rgb(0_0_0/0.12)] group-data-[disabled]/slider:bg-disabled-foreground group-data-[disabled]/slider:shadow-none',
              field.invalid ? 'bg-red-500' : 'bg-blue-500',
            )}
          />
        </SliderPrimitive.Track>
        {current.map((v, i) => (
          <SliderPrimitive.Thumb
            key={i}
            id={i === 0 ? field.id : undefined}
            aria-label={thumbLabels?.[i]}
            aria-labelledby={thumbLabels?.[i] ? undefined : field['aria-labelledby']}
            aria-describedby={field['aria-describedby']}
            aria-invalid={field['aria-invalid']}
            aria-valuetext={formatValue(v)}
            className={cn(
              'group/thumb relative block cursor-grab rounded-full border-2 border-b-4 bg-white transition-[scale,border-color] duration-150 ease-spring after:absolute after:-inset-2 after:rounded-full hover:scale-110 active:cursor-grabbing active:scale-110',
              field.invalid ? 'border-red-500' : 'border-blue-500',
              'data-[disabled]:cursor-not-allowed data-[disabled]:border-disabled-foreground data-[disabled]:hover:scale-100',
              lg ? 'size-9' : 'size-7',
            )}
          >
            {showValue !== 'never' && (
              <span
                aria-hidden
                className={cn(
                  'pointer-events-none absolute bottom-full left-1/2 mb-2.5 -translate-x-1/2 whitespace-nowrap rounded-lg px-2.5 py-1 text-small font-black tabular-nums text-white transition-[opacity,scale,translate] duration-200 ease-spring',
                  'after:absolute after:left-1/2 after:top-full after:-translate-x-1/2 after:border-x-[6px] after:border-t-[6px] after:border-x-transparent',
                  field.invalid ? 'bg-red-500 after:border-t-red-500' : 'bg-blue-500 after:border-t-blue-500',
                  'group-data-[disabled]/slider:bg-disabled-foreground group-data-[disabled]/slider:after:border-t-disabled-foreground',
                  showValue === 'always' || dragging
                    ? 'scale-100 opacity-100'
                    : 'translate-y-1 scale-75 opacity-0 group-hover/thumb:translate-y-0 group-hover/thumb:scale-100 group-hover/thumb:opacity-100 group-focus-visible/thumb:translate-y-0 group-focus-visible/thumb:scale-100 group-focus-visible/thumb:opacity-100',
                )}
              >
                {formatValue(v)}
              </span>
            )}
          </SliderPrimitive.Thumb>
        ))}
      </SliderPrimitive.Root>
      {marks && marks.length > 0 && (
        // inset by half a knob, where Radix puts the knob's centre at the ends
        <div aria-hidden className={cn('relative h-5 text-caption font-bold text-muted-foreground', lg ? 'mx-[18px]' : 'mx-3.5')}>
          {marks.map((m) => (
            <span key={m.value} className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: `${((m.value - min) / (max - min)) * 100}%` }}>
              {m.label ?? m.value}
            </span>
          ))}
        </div>
      )}
    </div>
  );
});
