/** A theme's colours as three overlapping dots (the theme picker and its placeholder). */
export function Swatches({ colors }: { colors: readonly string[] }) {
  return (
    <span aria-hidden className="flex -space-x-1.5">
      {colors.map((c) => <span key={c} className="size-4 rounded-full shadow-[inset_0_0_0_1px_rgb(0_0_0/0.18)] ring-2 ring-card" style={{ backgroundColor: c }} />)}
    </span>
  );
}
