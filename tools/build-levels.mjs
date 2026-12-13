#!/usr/bin/env node
// Reference validator + solver for the prototype levels (plain Node, no dependencies).
// It proves every level is solvable, computes the facts quoted in the level design docs,
// and emits the level JSON files exactly as the app must consume them.
// It generates the levels of the two games written in levels-source.mjs (drumul-lui-tup, balanta-lui-martinel). Every
// other game writes its level files by hand (content/levels/<gameId>/, checked by apps/web/scripts/validate-content.ts)
// and its voice lines in fragments, content/voice/games/<gameId>.{ro,en}.json. This tool checks every fragment line
// with the same rules as its own lines (and against id collisions); content/voice/lines.{ro,en}.json stay the shared
// and generated lines only, and content/build.mjs adds the fragments when it copies the script into the app, so a
// new game edits no shared file.
import { mkdirSync, writeFileSync, existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { navLevels, balLevels, sharedVoice, sharedVoiceEn, FREE_LEVELS, BAND_STARTS } from './levels-source.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
// `--check` (added in this repository, DECISIONS.md D-099): compare every output with the file on disk instead of
// writing it, and fail on a stale or unknown level file. Without the flag (or with `--write`) the tool writes, as before.
const CHECK = process.argv.includes('--check');
const written = new Set();
const stale = [];
const out = (p, s) => {
  const f = join(ROOT, p); written.add(f);
  if (CHECK) { if (!existsSync(f) || readFileSync(f, 'utf8') !== s) stale.push(p); return; }
  mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, s);
};
const pad = (n) => String(n).padStart(2, '0');
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const ARROW = { up: '↑', down: '↓', left: '←', right: '→' };
const cmdKey = (c) => (c.times > 1 ? `${c.dir}*${c.times}` : c.dir);
const cmdGlyph = (c) => ARROW[c.dir] + (c.times > 1 ? `×${c.times}` : '');
const fail = (m) => { console.error('LEVEL ERROR: ' + m); process.exitCode = 1; };
const note = (m) => console.log('note: ' + m);

// ---------- Two languages (doc 05 §3 `LocalizedText`, doc 19 §5) ----------
// Romanian is the source; English must exist for every text, must not be empty, must not be a copy of
// the Romanian text, and must not contain Romanian letters outside the proper names.
const NAMES = /Țup|Martinel|Ilinca/g;
const lettersOf = (t) => t.replace(NAMES, '').replace(/[^\p{L}]/gu, '');
function loc(where, ro, en) {
  if (typeof ro !== 'string' || !ro.trim()) fail(`${where}: missing Romanian text`);
  if (typeof en !== 'string' || !en.trim()) { fail(`${where}: missing English text`); return { ro, en: en ?? '' }; }
  if (en === ro && lettersOf(ro).length > 0) fail(`${where}: English text is a copy of the Romanian text`);
  if (/[ăâîșțĂÂÎȘȚşţŞŢ]/.test(en.replace(NAMES, ''))) fail(`${where}: English text contains Romanian letters`);
  if (/[“]/.test(ro)) fail(`${where}: Romanian text uses the English opening quotation mark`);
  if (/[„]/.test(en)) fail(`${where}: English text uses Romanian quotation marks`);
  return { ro, en };
}
// A level title is shown on the level node, in the success overlay and in teacher tables: at most 28 characters.
const TITLE_MAX = 28;
const checkTitle = (id, t) => { for (const l of ['ro', 'en']) if ([...t[l]].length > TITLE_MAX) fail(`${id} title (${l}): ${[...t[l]].length} characters > ${TITLE_MAX}`); return t; };
function enOf(id, lv) {
  const e = lv.en; if (!e) { fail(`${id}: no English block in levels-source.mjs`); return { hints: [] }; }
  if ((e.hints ?? []).length !== lv.hints.length) fail(`${id}: ${lv.hints.length} Romanian hint(s) but ${(e.hints ?? []).length} English`);
  if (!!e.successLine !== !!lv.successLine) fail(`${id}: successLine must exist in both languages or in neither`);
  return { ...e, hints: e.hints ?? [] };
}
// ---------- Free and plus (doc 05 §3 `LevelAccess`, doc 18 §1) ----------
const accessOf = (game, n) => (FREE_LEVELS[game].includes(n) ? 'free' : 'plus');
function checkFreePath(game, levels) {
  const max = levels.length, free = FREE_LEVELS[game], starts = BAND_STARTS[game];
  for (const n of free) if (!levels.some((l) => l.n === n)) fail(`${game}: FREE_LEVELS names level ${n}, which does not exist`);
  if (new Set(free).size !== free.length) fail(`${game}: FREE_LEVELS has a duplicate`);
  starts.forEach((from, i) => {
    const to = (starts[i + 1] ?? max + 1) - 1; const inBand = free.filter((n) => n >= from && n <= to).sort((a, b) => a - b);
    // A child without a plan must be able to start each age band and walk a gap-free run of levels.
    if (!inBand.includes(from)) fail(`${game}: the first level of the band starting at ${from} is not free`);
    inBand.forEach((n, k) => { if (n !== from + k) fail(`${game}: free levels of the band ${from}–${to} are not one run from its first level (${inBand.join(', ')})`); });
    console.log(` ${game} band ${from}–${to}: free ${inBand.join(', ') || 'none'}; plus ${Array.from({ length: to - from + 1 }, (_, k) => from + k).filter((n) => !inBand.includes(n)).join(', ') || 'none'}`);
  });
  // Information for the product owner, not an error: free levels whose teacher note builds on a plus level.
  for (const l of levels) { if (accessOf(game, l.n) !== 'free') continue;
    const refs = new Set();
    for (const m of l.buildsOn.matchAll(/[Nn]ivel(?:ul|urile) ([\d–, și]+)/g)) for (const part of m[1].split(/,|și/)) {
      const r = part.trim().match(/^(\d+)(?:–(\d+))?$/); if (!r) continue;
      for (let n = +r[1]; n <= +(r[2] ?? r[1]); n++) refs.add(n); }
    const plus = [...refs].filter((n) => accessOf(game, n) === 'plus');
    if (plus.length) note(`${game}-${pad(l.n)} is free but its „buildsOn” names plus level(s) ${plus.join(', ')}`);
  }
}

const registryPath = join(ROOT, 'content/curriculum/competencies.ro.json');
const registry = existsSync(registryPath) ? JSON.parse(readFileSync(registryPath, 'utf8')) : null;
// Every competence keeps its official Romanian wording in `text` and carries an English gloss in
// `unofficialEn`. The gloss is our translation for English-speaking readers; it has no official standing.
if (registry) for (const c of registry.competencies) {
  if (typeof c.unofficialEn !== 'string' || !c.unofficialEn.trim()) fail(`curriculum ${c.id}: missing unofficialEn gloss`);
  else if (c.unofficialEn === c.text) fail(`curriculum ${c.id}: unofficialEn is a copy of the official text`);
}
const gradeOf = (g) => (g.startsWith('prescolar') ? 'prescolar' : g);
const checkComp = (id, ids, grades) => { if (!registry) return; for (const c of ids) {
  const e = registry.competencies.find((x) => x.id === c.ref);
  if (!e) { fail(`${id}: unknown competency ${c.ref}`); continue; }
  if (!grades.map(gradeOf).includes(e.grade)) fail(`${id}: competency ${c.ref} is for ${e.grade}, level grades are ${grades.join(', ')}`);
} };
// Stickers: motif/background, both from fixed sets (doc 03 §10). 5 motifs per game x 3 backgrounds = 15 per game.
const MOTIFS = { nav: ['carrot', 'burrow', 'rock', 'bush', 'butterfly'], bal: ['apple', 'number-block', 'scale', 'sack', 'bear-paw'] };
const BACKGROUNDS = ['sun', 'violet', 'mint'];
const sticker = (game, n) => `${MOTIFS[game][(n - 1) % 5]}/${BACKGROUNDS[Math.floor((n - 1) / 5) % 3]}`;
const TRIGGERS = { nav: { idle: { idleMs: 9000 }, failedRuns: { failedRuns: 2 } }, bal: { idle: { idleMs: 12000 }, failedRuns: { failedRuns: 2 }, stuck: { movesWithoutSuccess: 8 } } };
// A hint names a trigger of the table above, or gives its own `{ movesWithoutSuccess: n }`: a struggle hint whose
// threshold follows the level's length (its shortest solution + 4), so a child who keeps missing gets a concrete hint.
const trig = (game, id, t) => {
  if (t && typeof t === 'object') { if (!Number.isInteger(t.movesWithoutSuccess) || Object.keys(t).length !== 1) fail(`${id}: bad hint trigger ${JSON.stringify(t)}`); return t; }
  const x = TRIGGERS[game][t]; if (!x) fail(`${id}: unknown hint trigger ${t}`); return x;
};

// ---------- Grid navigation ----------
function parseMap(map) {
  const rows = map.length, cols = map[0].length; let start = null, goal = null; const collectibles = [], blocked = new Set();
  map.forEach((line, r) => { if (line.length !== cols) throw new Error('ragged map');
    [...line].forEach((ch, c) => {
      if (ch === 'S') start = { col: c, row: r };
      else if (ch === 'G') goal = { col: c, row: r, kind: 'carrot' };
      else if (ch === 'H') goal = { col: c, row: r, kind: 'burrow' };
      else if (ch === 'C') collectibles.push({ col: c, row: r });
      else if ('#BW_'.includes(ch)) blocked.add(`${c},${r}`);
      else if (ch !== '.') throw new Error('bad map char ' + ch);
    }); });
  return { rows, cols, start, goal, collectibles, blocked };
}
function solveNav(lv) {
  const m = parseMap(lv.map); const full = (1 << m.collectibles.length) - 1; const needAll = !!lv.collectAll;
  const walk = (c, r) => c >= 0 && r >= 0 && c < m.cols && r < m.rows && !m.blocked.has(`${c},${r}`);
  const pick = (c, r, mask) => { m.collectibles.forEach((k, i) => { if (k.col === c && k.row === r) mask |= 1 << i; }); return mask; };
  const key = (s) => `${s.c},${s.r},${s.mask}`;
  const start = { c: m.start.col, r: m.start.row, mask: 0 };
  const dist = new Map([[key(start), 0]]), ways = new Map([[key(start), 1]]), prev = new Map(); let frontier = [start];
  let best = null, bestWays = 0, bestEnd = null, depth = 0;
  while (frontier.length && best === null) {
    depth++; const next = [];
    for (const s of frontier) for (const cmd of lv.palette) {
      let { c, r, mask } = s; let ok = true, won = false; const [dx, dy] = DIRS[cmd.dir];
      for (let i = 0; i < cmd.times; i++) {
        if (!walk(c + dx, r + dy)) { ok = false; break; }
        c += dx; r += dy; mask = pick(c, r, mask);
        if (c === m.goal.col && r === m.goal.row && (!needAll || mask === full)) { won = true; break; }
      }
      if (!ok) { if (lv.mode === 'direct') continue; else continue; } // direct: bump = no move; program: run fails
      const t = { c, r, mask }, k = key(t);
      if (won) { if (best === null) best = depth; if (depth === best) { bestWays += ways.get(key(s)); if (!bestEnd) { bestEnd = { from: key(s), cmd }; } } continue; }
      if (!dist.has(k)) { dist.set(k, depth); ways.set(k, ways.get(key(s))); prev.set(k, { from: key(s), cmd }); next.push(t); }
      else if (dist.get(k) === depth) ways.set(k, ways.get(k) + ways.get(key(s)));
    }
    frontier = next;
  }
  if (best === null) return null;
  const path = [bestEnd.cmd]; let k = bestEnd.from; while (prev.has(k)) { path.unshift(prev.get(k).cmd); k = prev.get(k).from; }
  return { min: best, ways: bestWays, example: path, hops: path.reduce((a, c) => a + c.times, 0), m };
}

const nav = navLevels.map((lv) => {
  const id = `nav-${pad(lv.n)}`; const s = solveNav(lv);
  if (!s) { fail(`${id} unsolvable`); return null; }
  if (lv.mode === 'program' && s.min > lv.slots) fail(`${id}: needs ${s.min} commands, has ${lv.slots} slots`);
  if (lv.palette.length === 0) fail(`${id}: empty palette`);
  checkComp(id, lv.competencies, lv.grades);
  if (!lv.hints.length) fail(`${id}: no hint`);
  if (lv.mode === 'direct' && lv.hints.some((h) => h[0] === 'failedRuns')) fail(`${id}: failedRuns hint in direct mode`);
  const en = enOf(id, lv);
  const hints = lv.hints.map(([trigger, text, highlight], i) => ({
    trigger: trig('nav', id, trigger), text: loc(`${id} hint ${i + 1}`, text, en.hints[i]), voice: `${id}.hint-${i + 1}`, highlight }));
  const json = {
    schemaVersion: 1, id, gameId: 'drumul-lui-tup', engine: 'grid-navigation', order: lv.order ?? lv.n, access: accessOf('nav', lv.n),
    title: checkTitle(id, loc(`${id} title`, lv.title, en.title)), ageBand: lv.age, grades: lv.grades, subject: 'orientare-spatiala', competencies: lv.competencies, difficulty: lv.difficulty,
    pedagogy: { objective: loc(`${id} objective`, lv.objective, en.objective), newConcept: loc(`${id} newConcept`, lv.newConcept, en.newConcept), buildsOn: loc(`${id} buildsOn`, lv.buildsOn, en.buildsOn) },
    instruction: { text: loc(`${id} intro`, lv.intro, en.intro), voice: `${id}.intro` }, demo: lv.demo, hints,
    success: { voice: s.m.goal.kind === 'burrow' ? 'nav.success.burrow' : 'nav.success.carrot', sticker: sticker('nav', lv.n) },
    config: { theme: lv.theme, map: lv.map,
      control: { mode: lv.mode, palette: lv.palette, slots: lv.mode === 'program' ? lv.slots : null, speakDirections: lv.age === '3-6' },
      rules: { collectAllBeforeGoal: !!lv.collectAll } },
    verified: { minCommands: s.min, hops: s.hops, optimalSolutions: s.ways, example: s.example.map(cmdKey) },
  };
  out(`content/levels/drumul-lui-tup/${id}.json`, JSON.stringify(json, null, 2) + '\n');
  return { lv, id, s, json };
}).filter(Boolean);

// ---------- Number balance ----------
// Pan capacity (doc 07 §4.1 `fits`): apples alone: at most 10; otherwise one row no wider than 404 units
// (block 96, sack 124, apple 74, gaps 8). Free items of one level are all of the same kind in the prototype.
const WIDTH = { block: 96, mystery: 124, unit: 74 };
function fits(lv, side, extraFree) {
  const freeKind = lv.items.find((i) => !i.locked)?.kind ?? 'unit';
  const kinds = [...lv.items.filter((i) => i.locked && i.at === side).map((i) => i.kind), ...Array(extraFree).fill(freeKind)];
  if (kinds.every((k) => k === 'unit')) return kinds.length <= 10;
  return kinds.reduce((a, k) => a + WIDTH[k], 0) + 8 * (kinds.length - 1) <= 404;
}
function solveBal(lv) {
  const free = lv.items.filter((i) => !i.locked); const base = { left: 0, right: 0 };
  for (const i of lv.items) if (i.locked) base[i.at] += i.value;
  const places = ['tray', ...lv.drop]; const sols = new Map();
  const rec = (idx, acc) => {
    if (idx === free.length) {
      const L = base.left + acc.left.reduce((a, b) => a + b, 0), R = base.right + acc.right.reduce((a, b) => a + b, 0);
      const used = acc.left.length + acc.right.length;
      if (L !== R || L === 0) return;
      if (lv.count?.exact != null && used !== lv.count.exact) return;
      if (!fits(lv, 'left', acc.left.length) || !fits(lv, 'right', acc.right.length)) return;
      const k = `L[${[...acc.left].sort((a, b) => a - b)}] R[${[...acc.right].sort((a, b) => a - b)}]`;
      sols.set(k, { left: [...acc.left].sort((a, b) => a - b), right: [...acc.right].sort((a, b) => a - b), total: L });
      return;
    }
    for (const p of places) { if (p !== 'tray') acc[p].push(free[idx].value); rec(idx + 1, acc); if (p !== 'tray') acc[p].pop(); }
  };
  rec(0, { left: [], right: [] });
  return { sols: [...sols.values()], base };
}
const desc = (items, at) => { const xs = items.filter((i) => i.at === at); if (!xs.length) return '—';
  const u = xs.filter((i) => i.kind === 'unit').length; const parts = [];
  for (const i of xs) { if (i.kind === 'block') parts.push(`cub ${i.value}${i.locked ? '' : ''}`); if (i.kind === 'mystery') parts.push(`sac „?” (ascunde ${i.value})`); }
  if (u) parts.push(`${u} ${u === 1 ? 'măr' : 'mere'}`); return parts.join(' + '); };

const bal = balLevels.map((lv) => {
  const id = `bal-${pad(lv.n)}`; const s = solveBal(lv); const need = lv.distinct ?? 1;
  if (s.sols.length < need) { fail(`${id}: ${s.sols.length} solutions, needs ${need}`); return null; }
  const ids = new Set(); for (const i of lv.items) { if (ids.has(i.id)) fail(`${id}: duplicate item id ${i.id}`); ids.add(i.id); }
  for (const side of ['left', 'right']) { const n = lv.items.filter((i) => i.at === side).length; if (n > 10) fail(`${id}: pan overflow`); }
  // Curriculum rule: MEM 1.6 for clasa pregatitoare lists only =, +, - ; no < or > below clasa I, no written signs in preschool-only levels.
  if (lv.equation === 'compare' && lv.grades.some((g) => g.startsWith('prescolar') || g === 'clasa-pregatitoare')) fail(`${id}: 'compare' ribbon not allowed for ${lv.grades.join(', ')}`);
  if (lv.equation !== 'none' && lv.grades.every((g) => g.startsWith('prescolar'))) fail(`${id}: preschool-only level must not show an equation ribbon`);
  checkComp(id, lv.competencies, lv.grades);
  if (!lv.hints.length) fail(`${id}: no hint`);
  if (!['live', 'on-request'].includes(lv.weighing)) fail(`${id}: weighing must be live or on-request`);
  if (lv.weighing === 'live' && lv.hints.some((h) => h[0] === 'failedRuns')) fail(`${id}: failedRuns hint needs on-request weighing`);
  if (lv.items.some((i) => i.kind === 'mystery' && (i.value > 10 || lv.weighing !== 'live'))) fail(`${id}: a sack hides at most 10 and needs live weighing`);
  for (const side of ['left', 'right']) if (!fits(lv, side, lv.items.filter((i) => !i.locked && i.at === side).length)) fail(`${id}: ${side} pan starts over capacity`);
  { const n = lv.items.filter((i) => !i.locked).length, max = lv.weighing === 'live' ? 10 : 9; if (n > max) fail(`${id}: ${n} free items do not fit the tray (max ${max}, doc 07 §5.4)`); }
  if ((lv.distinct ?? 1) > 3) fail(`${id}: at most 3 distinct solutions`);
  if (lv.equation !== 'none') { const terms = (side) => { const xs = lv.items.filter((i) => i.locked && i.at === side); const n = xs.filter((i) => i.kind !== 'unit').length + (xs.some((i) => i.kind === 'unit') ? 1 : 0); const ghosts = lv.drop.length === 1 && lv.drop[0] === side && lv.count?.exact ? lv.count.exact : 0; return Math.max(1, n + ghosts); }; if (terms('left') + terms('right') > 5) fail(`${id}: ribbon too long (${terms('left') + terms('right')} terms, max 5)`); }
  if ((lv.distinct ?? 1) > 1 && lv.weighing !== 'on-request') fail(`${id}: several solutions need on-request weighing`);
  const en = enOf(id, lv);
  if (lv.successLine) loc(`${id} success line`, lv.successLine, en.successLine);
  const hints = lv.hints.map(([trigger, text, highlight], i) => ({
    trigger: trig('bal', id, trigger), text: loc(`${id} hint ${i + 1}`, text, en.hints[i]), voice: `${id}.hint-${i + 1}`, highlight }));
  const json = {
    schemaVersion: 1, id, gameId: 'balanta-lui-martinel', engine: 'number-balance', order: lv.n, access: accessOf('bal', lv.n),
    title: checkTitle(id, loc(`${id} title`, lv.title, en.title)), ageBand: lv.age, grades: lv.grades, subject: lv.n <= 7 ? 'numeratie' : 'adunare-egalitate', competencies: lv.competencies, difficulty: lv.difficulty,
    pedagogy: { objective: loc(`${id} objective`, lv.objective, en.objective), newConcept: loc(`${id} newConcept`, lv.newConcept, en.newConcept), buildsOn: loc(`${id} buildsOn`, lv.buildsOn, en.buildsOn) },
    instruction: { text: loc(`${id} intro`, lv.intro, en.intro), voice: `${id}.intro` }, demo: lv.demo, hints,
    success: { voice: lv.successLine ? `${id}.success` : 'bal.balanced', sticker: sticker('bal', lv.n) },
    config: { theme: 'orchard', unit: 'apple', items: lv.items,
      rules: { weighing: lv.weighing, dropTargets: lv.drop, freeItemsOnPans: lv.count ?? null },
      display: { equation: lv.equation, pips: lv.pips },
      goal: { type: 'balance', distinctSolutions: need } },
    verified: { solutions: s.sols.length, examples: s.sols.slice(0, 6) },
  };
  out(`content/levels/balanta-lui-martinel/${id}.json`, JSON.stringify(json, null, 2) + '\n');
  return { lv, id, s, json };
}).filter(Boolean);

// ---------- Free path ----------
console.log('access:');
checkFreePath('nav', navLevels); checkFreePath('bal', balLevels);

// ---------- Voice manifests (one per language, identical ids) ----------
const voice = { ...sharedVoice }, voiceEn = { ...sharedVoiceEn };
for (const k of Object.keys(sharedVoice)) loc(`voice ${k}`, sharedVoice[k], sharedVoiceEn[k]);
for (const k of Object.keys(sharedVoiceEn)) if (!(k in sharedVoice)) fail(`voice ${k}: exists in English only`);
for (const { id, lv, json } of [...nav, ...bal]) {
  voice[`${id}.intro`] = json.instruction.text.ro; voiceEn[`${id}.intro`] = json.instruction.text.en;
  json.hints.forEach((h) => { voice[h.voice] = h.text.ro; voiceEn[h.voice] = h.text.en; });
  if (lv.successLine) { voice[`${id}.success`] = lv.successLine; voiceEn[`${id}.success`] = lv.en.successLine; }
}
// The age band of every level, generated or hand-written: a 3–6 intro has at most 12 words.
const ageOf = new Map([...nav, ...bal].map((x) => [x.id, x.lv.age]));
const GENERATED_GAMES = ['drumul-lui-tup', 'balanta-lui-martinel'];
const LEVEL_DIR = join(ROOT, 'content/levels');
for (const game of existsSync(LEVEL_DIR) ? readdirSync(LEVEL_DIR).filter((g) => !GENERATED_GAMES.includes(g)) : []) {
  for (const f of readdirSync(join(LEVEL_DIR, game)).filter((f) => /^[a-z]+-\d{2}\.json$/.test(f))) {
    try { const l = JSON.parse(readFileSync(join(LEVEL_DIR, game, f), 'utf8')); ageOf.set(l.id, l.ageBand); } catch { fail(`content/levels/${game}/${f}: not valid JSON`); }
  }
}
const baseVoice = { ...voice }, baseVoiceEn = { ...voiceEn };
// Fragments of the hand-written games: content/voice/games/<gameId>.{ro,en}.json, `{ "lines": { id: text } }`. Every
// id starts with the game's level prefix (`sir-01.intro`, `sir.not-yet`), exists in both languages and in no other file.
const FRAGMENTS = join(ROOT, 'content/voice/games');
const fragmentGames = existsSync(FRAGMENTS) ? [...new Set(readdirSync(FRAGMENTS).map((f) => f.match(/^([a-z0-9-]+)\.(ro|en)\.json$/)?.[1]).filter(Boolean))].sort() : [];
for (const f of existsSync(FRAGMENTS) ? readdirSync(FRAGMENTS) : []) if (!/^[a-z0-9-]+\.(ro|en)\.json$/.test(f)) fail(`content/voice/games/${f}: not a <gameId>.ro.json or <gameId>.en.json fragment`);
for (const game of fragmentGames) {
  const read = (lang) => {
    const f = join(FRAGMENTS, `${game}.${lang}.json`);
    if (!existsSync(f)) { fail(`content/voice/games/${game}.${lang}.json is missing`); return {}; }
    try { return JSON.parse(readFileSync(f, 'utf8')).lines ?? {}; } catch (e) { fail(`content/voice/games/${game}.${lang}.json: ${e.message}`); return {}; }
  };
  const ro = read('ro'), en = read('en');
  const gameFile = join(ROOT, 'apps/web/src/content/games', `${game}.json`);
  const prefix = existsSync(gameFile) ? JSON.parse(readFileSync(gameFile, 'utf8')).levelPrefix : null;
  if (!prefix) fail(`content/voice/games/${game}.*.json: apps/web/src/content/games/${game}.json (with its levelPrefix) does not exist`);
  for (const k of Object.keys(ro)) {
    if (prefix && !k.startsWith(`${prefix}.`) && !k.startsWith(`${prefix}-`)) fail(`voice ${k} (${game}): the id does not start with the game's prefix ${prefix}`);
    if (k in voice) { fail(`voice ${k} (${game}): the id is already used by another line`); continue; }
    if (!(k in en)) { fail(`voice ${k} (${game}): missing in ${game}.en.json`); continue; }
    loc(`voice ${k}`, ro[k], en[k]);
    voice[k] = ro[k]; voiceEn[k] = en[k];
  }
  for (const k of Object.keys(en)) if (!(k in ro)) fail(`voice ${k} (${game}): exists in English only`);
}
const words = (t) => t.replace(/[!?.,„”“’]/g, '').split(/\s+/).filter(Boolean).length;
// A caption is one line in the InstructionBanner (doc 12 §C.5): text area 1,096 stage units wide, and the
// smallest size it may use is 36. Width is estimated from the font's advance widths (tools/caption-metrics.json,
// produced by tools/measure-caption-font.mjs); the table ignores kerning, so 3 % of the width is kept in reserve.
const METRICS = JSON.parse(readFileSync(join(ROOT, 'tools/caption-metrics.json'), 'utf8'));
const CAPTION = { area: 1096, size: 36, reserve: 0.03 };
const captionWidth = (t) => [...t].reduce((a, c) => a + (METRICS.advances[c] ?? METRICS.fallback), 0) * CAPTION.size / 1000;
for (const [lang, set] of [['ro', voice], ['en', voiceEn]]) for (const [k, t] of Object.entries(set)) {
  if (/[şţŞŢ]/.test(t)) fail(`${k} (${lang}): cedilla diacritics`);
  const lim = /^[a-z]+-\d\d\.intro$/.test(k) && ageOf.get(k.slice(0, -'.intro'.length)) === '3-6' ? 12 : 16;
  if (words(t) > lim) fail(`${k} (${lang}): ${words(t)} words > ${lim}`);
  for (const c of t) if (!(c in METRICS.advances)) fail(`${k} (${lang}): character “${c}” is not in tools/caption-metrics.json`);
  const w = captionWidth(t), max = CAPTION.area * (1 - CAPTION.reserve);
  if (w > max) fail(`${k} (${lang}): caption is ${Math.round(w)} units wide at size ${CAPTION.size}, limit ${Math.round(max)} (${t.length} characters)`);
}
{ const a = Object.keys(voice).sort().join('|'), b = Object.keys(voiceEn).sort().join('|'); if (a !== b) fail('voice: the Romanian and English id sets differ'); }
out('content/voice/lines.ro.json', JSON.stringify({ locale: 'ro-RO', schemaVersion: 1, lines: baseVoice }, null, 2) + '\n');
out('content/voice/lines.en.json', JSON.stringify({ locale: 'en-GB', schemaVersion: 1, lines: baseVoiceEn }, null, 2) + '\n');

// ---------- Markdown fragments for the docs ----------
const compCell = (ids) => ids.map((c) => '`' + c.ref + '` (' + c.alignment + ')').join(', ');
const hintLines = (json) => json.hints.map((h, i) => `${i + 1}. „${h.text.ro}” — trigger \`${JSON.stringify(h.trigger)}\`, points at \`${h.highlight}\``).join('<br>');
// The English of the same level: what the child hears and reads, then the teacher notes.
const enRows = (json) => `| English: title, instruction, hints | “${json.title.en}” · “${json.instruction.text.en}” · ${json.hints.map((h, i) => `${i + 1}. “${h.text.en}”`).join(' ')} |\n`
  + `| English: teacher notes | Objective: ${json.pedagogy.objective.en} New concept: ${json.pedagogy.newConcept.en} Builds on: ${json.pedagogy.buildsOn.en} |\n`;
const accessRow = (json) => `| Access | \`${json.access}\` |\n`;
let md = '';
for (const { lv, id, s, json } of [...nav].sort((a, b) => a.json.order - b.json.order)) {
  md += `\n### ${id} — „${lv.title}”${json.order !== lv.n ? ` (played ${json.order}th)` : ''}\n\n`;
  md += '```\n' + lv.map.join('\n') + '\n```\n\n';
  md += `| Field | Value |\n|---|---|\n`;
  md += accessRow(json);
  md += `| Age band / grades | ${lv.age} · ${lv.grades.join(', ')} |\n| Difficulty | ${lv.difficulty} / 5 |\n`;
  md += `| Educational objective | ${lv.objective} |\n| New concept | ${lv.newConcept} |\n| Builds on | ${lv.buildsOn} |\n`;
  md += `| Competencies | ${compCell(lv.competencies)} |\n`;
  md += `| Grid / environment | ${s.m.cols} × ${s.m.rows}, theme \`${lv.theme}\`; start (${s.m.start.col},${s.m.start.row}); goal ${s.m.goal.kind === 'burrow' ? 'vizuină' : 'morcov'} at (${s.m.goal.col},${s.m.goal.row})${s.m.collectibles.length ? `; ${s.m.collectibles.length} morcov(i) de adunat` : ''}; ${s.m.blocked.size} blocked cell(s) |\n`;
  md += `| Control | \`${lv.mode}\`${lv.mode === 'program' ? `, ${lv.slots} slots` : ''}; palette: ${lv.palette.map(cmdGlyph).join(' ')} |\n`;
  md += `| Expected solution | ${s.example.map(cmdGlyph).join(' ')} — ${s.min} command(s), ${s.hops} hop(s); ${s.ways} optimal solution(s)${lv.mode === 'program' ? `; spare slots: ${lv.slots - s.min}` : ''} |\n`;
  md += `| Validation | ${lv.collectAll ? 'Success when Țup enters the burrow cell after collecting every carrot.' : 'Success when Țup enters the goal cell.'}${lv.mode === 'program' ? ' A run that ends elsewhere or hits a blocked cell is a retry.' : ' Bumps never fail the level.'} |\n`;
  md += `| Voice instruction | „${lv.intro}” (\`${id}.intro\`) |\n| Hints | ${hintLines(json)} |\n`;
  md += enRows(json);
  md += `| Demo | ${lv.demo ? '`' + JSON.stringify(lv.demo) + '`' : 'none'} |\n| Success feedback | voice \`${json.success.voice}\` + shared success line; sticker \`${json.success.sticker}\` |\n`;
}
out('content/levels/drumul-lui-tup/LEVELS.generated.md', md);
md = '';
for (const { lv, id, s, json } of bal) {
  const free = lv.items.filter((i) => !i.locked && i.at === 'tray');
  md += `\n### ${id} — „${lv.title}”\n\n| Field | Value |\n|---|---|\n`;
  md += accessRow(json);
  md += `| Age band / grades | ${lv.age} · ${lv.grades.join(', ')} |\n| Difficulty | ${lv.difficulty} / 5 |\n`;
  md += `| Educational objective | ${lv.objective} |\n| New concept | ${lv.newConcept} |\n| Builds on | ${lv.buildsOn} |\n`;
  md += `| Competencies | ${compCell(lv.competencies)} |\n`;
  md += `| Initial state | Left pan: ${desc(lv.items, 'left')}. Right pan: ${desc(lv.items, 'right')}. Tray: ${desc(lv.items, 'tray')}. |\n`;
  md += `| Weighing | ${lv.weighing === 'live' ? '`live`: the scale reacts to every item at once' : '`on-request`: the scale is held level until the child taps „Cântărește”'} |\n`;
  md += `| Interactions | Drop targets: ${lv.drop.join(', ')} pan${lv.count ? `; exactly ${lv.count.exact} free item(s) must be on the pans` : ''}; unlocked items can always go back to the tray |\n`;
  md += `| Display | Equation ribbon: \`${lv.equation}\`; pips on blocks: ${lv.pips ? 'yes' : 'no'} |\n`;
  md += `| Expected solution(s) | ${s.sols.length} valid end state(s): ${s.sols.slice(0, 6).map((x) => `${x.left.length ? 'left +' + x.left.join('+') + '; ' : ''}${x.right.length ? 'right +' + x.right.join('+') : 'right: nothing added'} (=${x.total})`).join(' · ')}${lv.distinct ? ` — the level asks for ${lv.distinct} different ones` : ''} |\n`;
  md += `| Validation | left sum = right sum, both > 0${lv.count ? `, and exactly ${lv.count.exact} free item(s) on the pans` : ''}${lv.distinct ? `, repeated until ${lv.distinct} distinct solutions are found` : ''} |\n`;
  md += `| Voice instruction | „${lv.intro}” (\`${id}.intro\`) |\n| Hints | ${hintLines(json)} |\n`;
  md += enRows(json).replace('|\n| English: teacher notes', `${lv.successLine ? ` · success: “${lv.en.successLine}”` : ''} |\n| English: teacher notes`);
  md += `| Demo | ${lv.demo ? '`' + JSON.stringify(lv.demo) + '`' : 'none'} |\n| Success feedback | ${lv.successLine ? `„${lv.successLine}” (\`${id}.success\`)` : 'voice `bal.balanced`'} + shared success line; sticker \`${json.success.sticker}\` |\n`;
}
out('content/levels/balanta-lui-martinel/LEVELS.generated.md', md);

console.log(`nav: ${nav.length} levels`); for (const { id, s, lv } of nav) console.log(` ${id} ${lv.mode.padEnd(7)} min=${s.min} hops=${s.hops} ways=${s.ways} slots=${lv.slots ?? '-'}  ${s.example.map(cmdGlyph).join(' ')}`);
console.log(`bal: ${bal.length} levels`); for (const { id, s, lv } of bal) console.log(` ${id} solutions=${s.sols.length} ${s.sols.slice(0, 5).map((x) => `[L+${x.left} R+${x.right}]`).join(' ')}`);
console.log(`voice lines: ro ${Object.keys(voice).length}, en ${Object.keys(voiceEn).length}${fragmentGames.length ? ` (fragments: ${fragmentGames.join(', ')})` : ''}`);
for (const [lang, set] of [['ro', voice], ['en', voiceEn]]) { const ws = Object.entries(set).map(([k, t]) => [captionWidth(t), k]).sort((x, y) => y[0] - x[0]);
  console.log(`captions ${lang}: ${Object.values(set).reduce((a, t) => a + words(t), 0)} words; widest ${ws[0][1]} = ${Math.round(ws[0][0])} of ${Math.round(CAPTION.area * (1 - CAPTION.reserve))} units at size ${CAPTION.size}`); }
{ const all = [...nav, ...bal].map((x) => x.json.access); console.log(`access: ${all.filter((a) => a === 'free').length} free, ${all.filter((a) => a === 'plus').length} plus`); }

// ---------- The hand-written "progression at a glance" tables must agree with the level data ----------
for (const [file, set] of [['tools/doc-parts/06a.md', nav], ['tools/doc-parts/07a.md', bal]]) {
  const text = readFileSync(join(ROOT, file), 'utf8');
  for (const { lv, json, id } of set) {
    const row = text.split('\n').find((l) => l.startsWith(`| ${json.order} | ${json.title.ro} |`));
    if (!row) { fail(`${file}: no table row for ${id} „${json.title.ro}”`); continue; }
    const cells = row.split('|').map((c) => c.trim());
    if (cells[3] !== json.title.en) fail(`${file}: ${id} English title is “${cells[3]}”, level data says “${json.title.en}”`);
    if (cells[4] !== json.access) fail(`${file}: ${id} access is ${cells[4]}, level data says ${json.access}`);
  }
}

// ---------- --check: stale or unknown files fail the run (D-099) ----------
if (CHECK) {
  for (const game of GENERATED_GAMES) {
    const dir = join(ROOT, 'content/levels', game);
    if (existsSync(dir)) for (const f of readdirSync(dir)) if (!written.has(join(dir, f))) stale.push(`content/levels/${game}/${f} (unknown)`);
  }
  for (const p of stale) console.error(`stale    ${p}`);
  if (stale.length) { console.error(`${stale.length} file(s) out of date: run node tools/build-levels.mjs`); process.exitCode = 1; }
  else if (!process.exitCode) console.log('check: every generated file is up to date');
}
