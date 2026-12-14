import { useId, type CSSProperties } from 'react';
import { Icon, type IconName } from './icons/Icon';
import css from './Slider.module.css';

export interface SliderProps {
  value: number;
  onChange: (v: number) => void;
  /** Fires once on release (pointer or key), e.g. to play a sample at the new volume (doc 12 §A.6). */
  onCommit?: () => void;
  label: string;
  min?: number;
  max?: number;
  step?: number;
  /** The value as shown in the badge (default: the number). */
  format?: (v: number) => string;
  /** Glyphs at the two ends (a quiet and a loud speaker). */
  iconStart?: IconName;
  iconEnd?: IconName;
}

/**
 * A range (D-109): a native `<input type="range">` (keyboard, screen readers and touch for free) drawn as a 12 px sunken
 * track with a violet fill and a light top band, and a 32 px white knob with a violet ring and a small bottom edge that
 * grows a little under the finger. The value sits in a badge beside the label; optional glyphs at the two ends.
 */
export function Slider({ value, onChange, onCommit, label, min = 0, max = 100, step = 10, format, iconStart, iconEnd }: SliderProps) {
  const id = useId();
  const pct = max === min ? 0 : ((value - min) / (max - min)) * 100;
  return (
    <div className={css.row}>
      <label htmlFor={id} className={css.label}>{label}</label>
      <output htmlFor={id} className={css.value}>{format ? format(value) : value}</output>
      {/* dragging the knob never drags a sheet it sits in (vaul's opt-out) */}
      <div className={css.track} data-vaul-no-drag="">
        {iconStart && <Icon name={iconStart} size={26} className={css.end} />}
        <input id={id} className={css.input} type="range" min={min} max={max} step={step} value={value}
          style={{ '--_p': `${pct}%` } as CSSProperties}
          onChange={(e) => onChange(Number(e.target.value))} onPointerUp={onCommit} onKeyUp={onCommit} />
        {iconEnd && <Icon name={iconEnd} size={26} className={css.end} />}
      </div>
    </div>
  );
}
