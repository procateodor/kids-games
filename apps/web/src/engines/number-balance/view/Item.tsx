import { Draggable } from '@/engine-kit/input/Draggable';
import type { Item, Place } from '../logic/types';
import { Apple } from './Apple';
import { MysterySack } from './MysterySack';
import { NumberBlock } from './NumberBlock';
import { PumpkinArt } from './art';
import css from './Scene.module.css';

export interface ItemSpriteProps {
  item: Item;
  place: Place;
  home: { x: number; y: number };
  w: number; h: number;
  label: string;
  disabled: boolean;
  pips: boolean;
  revealed: boolean;
  z?: number;
  onPick?(): void;
  onDrop(zone: string | null): boolean;
  onPoke(): void;
}

/** One item, wherever it stands: free items drag (or tap-to-move); locked items only answer a touch (`poke`). */
export function ItemSprite(p: ItemSpriteProps) {
  const it = p.item;
  return (
    <Draggable id={it.id} flipId={`item:${it.id}`} anchor={`item:${it.id}`} home={p.home} width={p.w} height={p.h}
      locked={it.locked || it.kind === 'mystery' || it.kind === 'pumpkin'} disabled={p.disabled} label={p.label} z={p.z} onPick={p.onPick}
      className={css.item} onDrop={p.onDrop} onPoke={p.onPoke}
      target={p.place === 'tray' ? 'primary' : Math.min(p.w, p.h) >= 96 ? 'object' : 'exception'}>
      <span className={css.itemArt} data-kind={it.kind} data-place={p.place} data-el={`item:${it.id}`}>
        {it.kind === 'unit' ? <Apple />
          : it.kind === 'block' ? <NumberBlock value={it.value} locked={it.locked} pips={p.pips} w={p.w} h={p.h} placed={p.place !== 'tray'} />
            : it.kind === 'pumpkin' ? <PumpkinArt value={it.value} />
              : <MysterySack revealed={p.revealed} value={it.value} tag={it.tag} />}
      </span>
    </Draggable>
  );
}
