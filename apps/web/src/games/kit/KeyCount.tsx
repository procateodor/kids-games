/** How many times a key may still be pressed, on its corner. */
export const KeyCount = ({ n }: { n: number }) => (
  <span aria-hidden className="absolute -top-2 -right-2 grid h-6 min-w-6 place-items-center rounded-full border-2 border-(--neutral-edge) bg-card px-1 text-caption font-black text-heading tabular-nums">{n}</span>
);
