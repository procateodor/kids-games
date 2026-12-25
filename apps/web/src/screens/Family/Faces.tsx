import { Character, cn, type CharacterId } from '@poiana/ui';
import { NAMES } from './words';

/** A child's face on its disc: the friend chosen for them (their own character takes its place when src/avatar can draw one). */
export function Face({ face, size, className }: { face: CharacterId; size: number; className?: string }) {
  return (
    <span aria-hidden className={cn('grid shrink-0 place-items-center overflow-hidden rounded-2xl bg-info-soft', className)}>
      <Character who={face} pose="idle" size={size} motion={false} shadow={false} className="h-auto w-[86%]" />
    </span>
  );
}

/** The free friends side by side: one press chooses. */
export function FacePicker({ label, faces, onPick }: { label: string; faces: readonly CharacterId[]; onPick(face: CharacterId): void }) {
  return (
    <div role="group" aria-label={label} className="grid grid-cols-[repeat(auto-fill,minmax(min(4.5rem,100%),1fr))] gap-2">
      {faces.map((f) => (
        <button key={f} type="button" data-face={f} onClick={() => onPick(f)}
          className="grid justify-items-center gap-0.5 rounded-2xl border-2 border-b-4 border-border-strong bg-card px-1 pt-2 pb-1 text-caption font-extrabold text-foreground transition-[background-color,translate] duration-150 hover:bg-muted active:mb-0.5 active:translate-y-0.5 active:border-b-2">
          <Character who={f} pose="idle" size={56} motion={false} shadow={false} className="pointer-events-none" />
          {NAMES[f]}
        </button>
      ))}
    </div>
  );
}
