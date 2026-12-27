import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button, cn } from '@poiana/ui';
import type { Locale } from '../../kit/types';
import { ANIMAL_IDS, PALETTES, PATTERNS, animalGifts } from '../engine/data';
import { ANIMAL_NAMES, NICKS, NICK_A, NICK_B, nickname } from '../engine/names';
import { cornerOf, type Save } from '../engine/save';
import { setLook } from '../engine/shop';
import { STAT_IDS } from '../engine/types';
import { drawPortrait } from '../render/art';
import { Art } from '../ui/Art';
import { OWN_SAY, OWN_WORDS } from '../own/words';
import type { CampStrings } from './strings';

/** (A picture to choose gives a little under the finger, as every key does.) */
const CHIP = 'chosen-key transition-[scale] duration-150 ease-(--ease-spring) active:scale-95 active:duration-75 grid place-items-center rounded-2xl border-2 border-border bg-card p-1 text-caption font-extrabold text-foreground aria-pressed:border-blue-400 aria-pressed:bg-info-soft';

/** One half of the nickname: the word now, with a key to the one before and a key to the next. Nothing is typed. */
function Picker({ label, word, t, onStep }: { label: string; word: string; t: CampStrings; onStep(by: number): void }) {
  return (
    <div className="flex items-center gap-1.5" role="group" aria-label={label}>
      <Button type="button" variant="neutral" size="icon-sm" aria-label={t.look.prev(label)} onClick={() => onStep(-1)}><ChevronLeft aria-hidden /></Button>
      <span className="min-w-0 flex-1 truncate rounded-xl bg-muted px-2 py-2 text-center text-small font-extrabold text-heading" aria-live="polite">{word}</span>
      <Button type="button" variant="neutral" size="icon-sm" aria-label={t.look.next(label)} onClick={() => onStep(1)}><ChevronRight aria-hidden /></Button>
    </div>
  );
}

/**
 * The champion's maker (D-199): an animal of twelve, a coat of six, a pattern of four, and a nickname put together
 * from two lists. Everything is chosen, nothing typed. The same in the camp and before the very first match.
 */
export function Maker({ t, locale, save, onChange }: { t: CampStrings; locale: Locale; save: Save; onChange(next: Save): void }) {
  const look = cornerOf(save).look;
  const gifts = animalGifts(save.animal);
  return (
    <div className="grid gap-3" data-maker>
      <div className="flex items-center gap-3">
        <Art size={96} className="rounded-2xl bg-info-soft" draw={(ctx, size, pal) => drawPortrait(ctx, look, size, pal)} />
        <p className="min-w-0 flex-1 text-small font-bold text-muted-foreground">
          <b className="block text-body font-black text-heading" data-nick>{nickname(save.nick[0], save.nick[1])[locale]}</b>
          <span className="block">{ANIMAL_NAMES[save.animal]![locale]} · {t.look.gifts(t.stat[STAT_IDS[gifts[0]]!].name, t.stat[STAT_IDS[gifts[1]]!].name)}</span>
          {/* (its own move, once the road has brought it: the first champion's match) */}
          {save.cleared >= 7 && <span className="block" data-own>{OWN_SAY[locale].mine(OWN_WORDS[save.animal]!.name[locale], OWN_WORDS[save.animal]!.about[locale])}</span>}
        </p>
      </div>
      <fieldset className="grid gap-1.5">
        <legend className="text-caption font-extrabold tracking-wide text-muted-foreground uppercase">{t.look.animal}</legend>
        <div className="grid grid-cols-3 min-[22.5rem]:grid-cols-4 gap-1.5 sm:grid-cols-6">
          {ANIMAL_IDS.map((id, i) => (
            <button key={id} type="button" aria-pressed={save.animal === i} className={CHIP} onClick={() => onChange(setLook(save, { animal: i }))}>
              <Art size={48} draw={(ctx, size, pal) => drawPortrait(ctx, { ...look, animal: i }, size, pal)} />
              <span className="max-w-full truncate">{ANIMAL_NAMES[i]![locale]}</span>
            </button>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-3 sm:grid-cols-2">
        <fieldset className="grid gap-1.5">
          <legend className="text-caption font-extrabold tracking-wide text-muted-foreground uppercase">{t.look.colours}</legend>
          <div className="grid grid-cols-3 gap-1.5">
            {Array.from({ length: PALETTES }, (_, i) => (
              <button key={i} type="button" aria-pressed={save.palette === i} className={cn(CHIP, 'min-h-11')} onClick={() => onChange(setLook(save, { palette: i }))}>
                <Art size={40} draw={(ctx, size, pal) => drawPortrait(ctx, { ...look, palette: i }, size, pal)} />
                <span>{t.palettes[i]}</span>
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset className="grid content-start gap-1.5">
          <legend className="text-caption font-extrabold tracking-wide text-muted-foreground uppercase">{t.look.pattern}</legend>
          <div className="grid grid-cols-2 gap-1.5">
            {Array.from({ length: PATTERNS }, (_, i) => (
              <button key={i} type="button" aria-pressed={save.pattern === i} className={cn(CHIP, 'min-h-11')} onClick={() => onChange(setLook(save, { pattern: i }))}>
                <Art size={40} draw={(ctx, size, pal) => drawPortrait(ctx, { ...look, pattern: i }, size, pal)} />
                <span>{t.patterns[i]}</span>
              </button>
            ))}
          </div>
        </fieldset>
      </div>
      <fieldset className="grid gap-1.5">
        <legend className="text-caption font-extrabold tracking-wide text-muted-foreground uppercase">{t.look.nick}</legend>
        <div className="grid gap-1.5 sm:grid-cols-2">
          <Picker label={t.look.first} word={NICK_A[locale][save.nick[0]]!} t={t} onStep={(by) => onChange(setLook(save, { nick: [(save.nick[0] + by + NICKS) % NICKS, save.nick[1]] }))} />
          <Picker label={t.look.second} word={NICK_B[locale][save.nick[1]]!} t={t} onStep={(by) => onChange(setLook(save, { nick: [save.nick[0], (save.nick[1] + by + NICKS) % NICKS] }))} />
        </div>
      </fieldset>
    </div>
  );
}
