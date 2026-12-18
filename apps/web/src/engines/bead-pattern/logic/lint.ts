import type { LevelEnvelope } from '@/engine-kit/types';
import type { ModConfig } from '../schema';
import { answerPositions, inferPeriod, mirrorOf, parseToken, PICTURES, visiblePositions, type Attr } from './tokens';

const attrOf = (t: string, attr: Attr) => { const k = parseToken(t); return k.kind === 'bead' ? k[attr] : t; };
const count = (xs: string[]) => xs.reduce((m, x) => m.set(x, (m.get(x) ?? 0) + 1), new Map<string, number>());

/** The checks the schema cannot express (games plan §2.C, „Lint”), including those that read the envelope. */
export function lint(config: ModConfig, level?: LevelEnvelope): string[] {
  const p: string[] = [];
  const n = config.sequence.length;
  const kinds = new Set(config.sequence.map((t) => parseToken(t).kind));
  const answers = answerPositions(config);

  if (new Set(config.hidden).size !== config.hidden.length) p.push('duplicate hidden positions');
  if (new Set(config.decoys.map((d) => d.at)).size !== config.decoys.length) p.push('duplicate decoy positions');
  for (const h of config.hidden) if (h >= n) p.push(`hidden position ${h} is beyond the cord (${n})`);
  for (const d of config.decoys) {
    if (d.at >= n) p.push(`decoy position ${d.at} is beyond the cord (${n})`);
    else {
      if (config.hidden.includes(d.at)) p.push(`decoy position ${d.at} is also hidden`);
      if (d.shows === config.sequence[d.at]) p.push(`decoy at ${d.at} shows the right token`);
      if (parseToken(d.shows).kind !== parseToken(config.sequence[d.at]!).kind) p.push(`decoy at ${d.at} is not the same kind of token`);
    }
  }
  if (!answers.length) p.push('nothing to fill: no hidden position and no decoy');
  if (kinds.size > 1) p.push('beads, pictures and rhythm beads are not mixed on one cord');
  for (const t of [...config.sequence, ...config.tray, ...config.decoys.map((d) => d.shows)]) {
    const k = parseToken(t);
    if (k.kind === 'pic' && !(PICTURES as readonly string[]).includes(k.name)) p.push(`unknown picture ${t}`);
  }
  if (kinds.has('pic')) {
    if (config.rule !== 'given') p.push('a picture story uses the rule „given”');
    // every place is hidden, or every place but the first (the story's start is shown, so the order cannot be read
    // backwards, e.g. egg → chick → hen); at least two to place, and no decoy
    if (config.decoys.length) p.push('a picture story has no decoy');
    const givesOnlyFirst = Array.from({ length: n }, (_, i) => i).every((i) => i === 0 || config.hidden.includes(i));
    if (!givesOnlyFirst) p.push('a picture story hides every place, or every place but the first');
    if (config.hidden.length < 2) p.push('a picture story has at least two pictures to place');
  }
  if (config.tray.some((t) => parseToken(t).kind !== [...kinds][0])) p.push('a tray tile is not the same kind of token as the cord');

  // the tray holds the answers, as a multiset
  const need = count(answers.map((a) => config.sequence[a]!));
  const have = count(config.tray);
  for (const [t, k] of need) if ((have.get(t) ?? 0) < k) p.push(`the tray lacks ${t} (needs ${k}, has ${have.get(t) ?? 0})`);

  if (config.unitHint !== 'none' && config.rule === 'given') p.push('a unit hint needs the rule „repeat”, „mirror” or „layers”');
  if (config.rule === 'mirror') lintMirror(config, answers, p);
  if (config.rule === 'layers') lintLayers(config, answers, kinds, p, level);
  if (config.rule === 'repeat') {
    const per = inferPeriod(config);
    const vis = visiblePositions(config);
    if (per === null) p.push('the visible beads show no repeating unit');
    else {
      for (const a of answers) {
        const rep = vis.find((v) => v % per === a % per);
        if (rep === undefined) p.push(`position ${a} cannot be inferred: no visible bead in its place of the unit (period ${per})`);
        else if (config.sequence[rep] !== config.sequence[a]) p.push(`position ${a}: the unit of period ${per} gives ${config.sequence[rep]}, not ${config.sequence[a]}`);
      }
      if (level) {
        const min = level.ageBand === '3-6' ? 2 * per : config.unitHint === 'before' ? per : per + 1;
        if (vis.length < min) p.push(`${vis.length} visible beads; ages ${level.ageBand} need at least ${min} (period ${per})`);
        if (config.unitHint === 'before' && !Array.from({ length: per }, (_, i) => i).every((i) => vis.includes(i))) p.push('„before”: the first unit must be visible');
      }
    }
  }
  if (level) {
    if (level.ageBand === '3-6' && config.checking !== 'live') p.push('ages 3–6 check live');
    if (level.ageBand === '3-6' && config.tray.length > 5) p.push(`ages 3–6: at most 5 tray tiles (${config.tray.length})`);
    if (level.ageBand === '3-6' && config.decoys.length) p.push('ages 3–6: no decoy');
    for (const h of level.hints) {
      if ('failedRuns' in h.trigger && config.checking !== 'on-request') p.push('a failedRuns hint needs on-request checking');
    }
  }
  return p;
}

/** `mirror` (D-120): the cord reads the same from both ends, and every answer's mirror place is shown. */
function lintMirror(config: ModConfig, answers: number[], p: string[]) {
  if (config.sequence.some((t, i) => t !== config.sequence[mirrorOf(config, i)])) p.push('a mirror cord reads the same from both ends');
  for (const a of answers) {
    const m = mirrorOf(config, a);
    if (m === a) p.push(`position ${a} is the mirror's centre: nothing shows it`);
    else if (answers.includes(m)) p.push(`position ${a}: its mirror place ${m} is not shown`);
  }
}

/**
 * `layers` (D-120): beads whose shape and colour each repeat in a rhythm of their own (two different periods, both
 * above 1, else the level is a plain `repeat`); every answer's shape and colour follow from visible beads, and the
 * cord shows enough of both rhythms. For ages 7–10.
 */
function lintLayers(config: ModConfig, answers: number[], kinds: Set<string>, p: string[], level?: LevelEnvelope) {
  if (level?.ageBand === '3-6') p.push('the rule „layers” is for ages 7–10');
  if (!kinds.has('bead') || kinds.size > 1) { p.push('the rule „layers” needs beads'); return; }
  const shape = inferPeriod(config, 'shape');
  const color = inferPeriod(config, 'color');
  if (shape === null || color === null) { p.push('the visible beads show no shape rhythm or no colour rhythm'); return; }
  const per: Record<Attr, number> = { shape, color };
  if (per.shape === 1 || per.color === 1 || per.shape === per.color) {
    p.push(`shapes (every ${per.shape}) and colours (every ${per.color}) need rhythms of their own; else use „repeat”`);
  }
  const vis = visiblePositions(config);
  for (const a of answers) {
    for (const attr of ['shape', 'color'] as const) {
      const k = per[attr];
      const rep = vis.find((v) => v % k === a % k);
      if (rep === undefined) p.push(`position ${a}: no visible bead shows its ${attr} (every ${k})`);
      else if (attrOf(config.sequence[rep]!, attr) !== attrOf(config.sequence[a]!, attr)) {
        p.push(`position ${a}: the ${attr} rhythm (every ${k}) gives ${attrOf(config.sequence[rep]!, attr)}, not ${attrOf(config.sequence[a]!, attr)}`);
      }
    }
  }
  if (vis.length < per.shape + per.color) p.push(`${vis.length} visible beads; rhythms of ${per.shape} and ${per.color} need at least ${per.shape + per.color}`);
  const first = Math.max(per.shape, per.color);
  if (config.unitHint === 'before' && !Array.from({ length: first }, (_, i) => i).every((i) => vis.includes(i))) {
    p.push('„before”: the first unit of each rhythm must be visible');
  }
}
