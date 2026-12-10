#!/usr/bin/env node
// Dependency-free generator, validator and reference solver for the level content (doc 05 §9).
//   node tools/build-levels.mjs --write   regenerate content/levels/**, content/voice/*.json (with `verified`)
//   node tools/build-levels.mjs --check   regenerate in memory and fail if any file on disk differs, or on any error
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NAV_LEVELS, BAL_LEVELS, SHARED_LINES, FREE_LEVELS, sticker } from './levels-source.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const mode = process.argv.includes('--write') ? 'write' : 'check';
const errors = [];
const warnings = [];
const err = (id, msg) => errors.push(`${id}: ${msg}`);

// ------------------------------------------------------------------ shared helpers
const pad = (n) => String(n).padStart(2, '0');
const words = (s) => s.trim().split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
const CEDILLA = /[şţŞŢ]/;
const RO_LETTERS = /[ăâîșțĂÂÎȘȚ]/;
const NAMES = /Țup|Martinel/g;

let METRICS = null;
const metricsPath = join(ROOT, 'tools/caption-metrics.json');
if (existsSync(metricsPath)) METRICS = JSON.parse(readFileSync(metricsPath, 'utf8'));
/** Estimated width of a caption at 36 units in Nunito 700 (doc 09 §3.2 rule 10). */
function captionWidth(text) {
  if (!METRICS) return null;
  let w = 0;
  for (const ch of text) {
    const adv = METRICS.advances[ch];
    if (adv === undefined) return { unknown: ch };
    w += adv;
  }
  return { width: (w * 36) / METRICS.unitsPerEm };
}
const CAPTION_LIMIT = 1063;

// ------------------------------------------------------------------ navigation
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const ARROW = { up: '↑', down: '↓', left: '←', right: '→' };
const cmdKey = (c) => (c.times === 1 ? c.dir : `${c.dir}*${c.times}`);

export function parseMap(map) {
  const rows = map.length;
  const cols = map[0].length;
  let start = null;
  let goal = null;
  const collectibles = [];
  const blocked = {};
  map.forEach((row, r) =>
    [...row].forEach((ch, c) => {
      if (ch === 'S') start = { col: c, row: r };
      if (ch === 'G' || ch === 'H') goal = { col: c, row: r, kind: ch === 'G' ? 'carrot' : 'burrow' };
      if (ch === 'C') collectibles.push({ col: c, row: r });
      if (ch === '#') blocked[`${c},${r}`] = 'rock';
      if (ch === 'B') blocked[`${c},${r}`] = 'bush';
      if (ch === 'W') blocked[`${c},${r}`] = 'pond';
      if (ch === '_') blocked[`${c},${r}`] = 'void';
    }),
  );
  return { rows, cols, start, goal, collectibles, blocked };
}

function lintNav(cfg, id) {
  const m = cfg.map;
  if (m.some((r) => r.length !== m[0].length)) err(id, 'rows of different lengths');
  const all = m.join('');
  if ((all.match(/S/g) ?? []).length !== 1) err(id, 'not exactly one S');
  if ((all.match(/[GH]/g) ?? []).length !== 1) err(id, 'not exactly one of G/H');
  const { mode, slots, palette } = cfg.control;
  if (mode === 'program' && slots === null) err(id, 'slots null in program mode');
  if (mode === 'direct' && slots !== null) err(id, 'slots set in direct mode');
  const keys = palette.map(cmdKey);
  if (new Set(keys).size !== keys.length) err(id, 'duplicate palette entries');
  if (cfg.rules.collectAllBeforeGoal && !all.includes('C')) err(id, 'collectAllBeforeGoal without C');
  if (mode === 'direct' && palette.some((c) => c.times > 1)) err(id, 'times > 1 in direct mode');
  if (m.length > 5 || m[0].length > 7) err(id, 'board larger than 7 × 5');
}

export function solveNav(cfg) {
  const pm = parseMap(cfg.map);
  const full = (1 << pm.collectibles.length) - 1;
  const cIndex = new Map(pm.collectibles.map((c, i) => [`${c.col},${c.row}`, i]));
  const palette = cfg.control.palette;
  const needAll = cfg.rules.collectAllBeforeGoal;
  // apply one command; returns { won, state, hops } or null if it bumps
  const apply = ([c, r, mask], cmd) => {
    let hops = 0;
    for (let i = 0; i < cmd.times; i++) {
      const [dc, dr] = DIRS[cmd.dir];
      const nc = c + dc;
      const nr = r + dr;
      if (nc < 0 || nr < 0 || nc >= pm.cols || nr >= pm.rows || pm.blocked[`${nc},${nr}`]) return null;
      c = nc; r = nr; hops++;
      const ci = cIndex.get(`${c},${r}`);
      if (ci !== undefined) mask |= 1 << ci;
      if (c === pm.goal.col && r === pm.goal.row && (!needAll || mask === full)) return { won: true, hops };
    }
    return { won: false, state: [c, r, mask], hops };
  };
  const key = (s) => s.join(',');
  const startState = [pm.start.col, pm.start.row, 0];
  let frontier = [{ s: startState, count: 1, path: [], hops: 0 }];
  const seen = new Set([key(startState)]);
  for (let depth = 1; depth <= 40 && frontier.length; depth++) {
    const next = new Map();
    let wonCount = 0;
    let example = null;
    for (const node of frontier) {
      for (const cmd of palette) {
        const res = apply(node.s, cmd);
        if (!res) continue;
        if (res.won) {
          wonCount += node.count;
          if (!example) example = { path: [...node.path, cmd], hops: node.hops + res.hops };
          continue;
        }
        const k = key(res.state);
        if (seen.has(k)) continue;
        const e = next.get(k);
        if (e) { e.count += node.count; continue; }
        next.set(k, { s: res.state, count: node.count, path: [...node.path, cmd], hops: node.hops + res.hops });
      }
    }
    if (wonCount > 0) {
      const ex = example.path;
      const script =
        cfg.control.mode === 'direct'
          ? ex.map((c) => ({ type: 'move', command: c }))
          : [...ex.map((c) => ({ type: 'append', command: c })), { type: 'run' }];
      return {
        solvable: true,
        facts: { minCommands: depth, hops: example.hops, optimalSolutions: wonCount, example: ex.map(cmdKey) },
        script,
      };
    }
    for (const k of next.keys()) seen.add(k);
    frontier = [...next.values()];
  }
  return { solvable: false, facts: {}, script: [] };
}

// ------------------------------------------------------------------ balance
const WIDTH = { mystery: 124, block: 96, unit: 74 };
export function fits(items) {
  if (items.length === 0) return true;
  if (items.every((i) => i.kind === 'unit')) return items.length <= 10;
  const w = items.reduce((a, i) => a + WIDTH[i.kind], 0) + 8 * (items.length - 1);
  return w <= 404;
}

function ribbonTerms(cfg) {
  const exact = cfg.rules.freeItemsOnPans?.exact ?? null;
  const single = cfg.rules.dropTargets.length === 1 ? cfg.rules.dropTargets[0] : null;
  const side = (pan) => {
    const on = cfg.items.filter((i) => i.at === pan);
    const locked = on.filter((i) => i.locked);
    const free = on.filter((i) => !i.locked);
    let terms = 0;
    let appleRun = false;
    for (const i of [...locked, ...free]) {
      if (i.kind === 'unit') { if (!appleRun) terms++; appleRun = true; } else { terms++; appleRun = false; }
    }
    if (exact !== null && single === pan) terms += Math.max(0, exact - free.length);
    if (terms === 0) terms = 1;
    return terms;
  };
  return side('left') + side('right');
}

function lintBal(cfg, lvl, id) {
  const ids = cfg.items.map((i) => i.id);
  if (new Set(ids).size !== ids.length) err(id, 'duplicate item ids');
  for (const i of cfg.items) {
    if (i.kind === 'unit' && i.value !== 1) err(id, `${i.id}: unit with value ≠ 1`);
    if (i.locked && i.at === 'tray') err(id, `${i.id}: locked item in tray`);
    if (!i.locked && i.at !== 'tray' && !cfg.rules.dropTargets.includes(i.at)) err(id, `${i.id}: free item on a non-target pan`);
    if (i.kind === 'mystery' && (!i.locked || i.value > 10 || cfg.rules.weighing === 'on-request'))
      err(id, `${i.id}: mystery rules`);
  }
  for (const pan of ['left', 'right']) {
    const on = cfg.items.filter((i) => i.at === pan);
    if (!cfg.rules.dropTargets.includes(pan) && on.length === 0) err(id, `${pan}: not a target and empty`);
    if (!fits(on)) err(id, `${pan}: starting pan does not fit`);
  }
  if (cfg.goal.distinctSolutions > 1 && (!cfg.rules.freeItemsOnPans || cfg.rules.weighing === 'live'))
    err(id, 'several solutions need exact and on-request');
  const tray = cfg.items.filter((i) => i.at === 'tray').length;
  if (tray > (cfg.rules.weighing === 'live' ? 10 : 9)) err(id, 'too many tray items');
  if (cfg.display.equation !== 'none' && ribbonTerms(cfg) > 5) err(id, 'ribbon has more than five terms');
  const early = ['prescolar-3-5', 'prescolar-5-6', 'clasa-pregatitoare'];
  if (cfg.display.equation === 'compare' && lvl.grades.some((g) => early.includes(g)))
    err(id, '„compare” ribbon on a preschool or clasa pregătitoare level');
  if (cfg.display.equation !== 'none' && lvl.grades.every((g) => g.startsWith('prescolar')))
    err(id, 'ribbon on an all-preschool level');
}

export function solveBal(cfg) {
  const free = cfg.items.filter((i) => !i.locked);
  const targets = cfg.rules.dropTargets;
  const options = ['tray', ...targets];
  const base = options.length;
  const total = base ** free.length;
  const keys = new Map();
  for (let n = 0; n < total; n++) {
    const place = {};
    let x = n;
    for (const it of free) { place[it.id] = options[x % base]; x = Math.floor(x / base); }
    const at = (i) => (i.locked ? i.at : place[i.id]);
    const left = cfg.items.filter((i) => at(i) === 'left');
    const right = cfg.items.filter((i) => at(i) === 'right');
    const sum = (a) => a.reduce((s, i) => s + i.value, 0);
    if (sum(left) === 0 || sum(left) !== sum(right)) continue;
    const onPans = free.filter((i) => place[i.id] !== 'tray').length;
    if (cfg.rules.freeItemsOnPans && onPans !== cfg.rules.freeItemsOnPans.exact) continue;
    if (!fits(left) || !fits(right)) continue;
    const fl = left.filter((i) => !i.locked).map((i) => i.value).sort((a, b) => a - b);
    const fr = right.filter((i) => !i.locked).map((i) => i.value).sort((a, b) => a - b);
    const k = `${fl.join(',')}|${fr.join(',')}`;
    if (!keys.has(k)) keys.set(k, { place, left: fl, right: fr, total: sum(left) });
  }
  const sols = [...keys.values()];
  const script = [];
  const current = Object.fromEntries(free.map((i) => [i.id, i.at]));
  for (const s of sols.slice(0, cfg.goal.distinctSolutions)) {
    for (const it of free) if (current[it.id] !== 'tray' && s.place[it.id] === 'tray') {
      script.push({ type: 'place', itemId: it.id, to: 'tray' }); current[it.id] = 'tray';
    }
    for (const it of free) if (s.place[it.id] !== 'tray' && current[it.id] !== s.place[it.id]) {
      script.push({ type: 'place', itemId: it.id, to: s.place[it.id] }); current[it.id] = s.place[it.id];
    }
    if (cfg.rules.weighing === 'on-request') script.push({ type: 'weigh' });
    for (const it of free) current[it.id] = cfg.goal.distinctSolutions > 1 ? 'tray' : current[it.id];
  }
  return {
    solvable: sols.length >= cfg.goal.distinctSolutions,
    facts: { solutions: sols.length, examples: sols.slice(0, 6).map(({ left, right, total }) => ({ left, right, total })) },
    script,
  };
}

// ------------------------------------------------------------------ building the files
const lines = { ro: {}, en: {} };
const addLine = (id, txt) => { lines.ro[id] = txt.ro; lines.en[id] = txt.en; };
for (const [k, v] of Object.entries(SHARED_LINES)) addLine(k, v);

function envelope(src) {
  const prefix = src.game;
  const id = `${prefix}-${pad(src.n)}`;
  const hints = src.hints.map(([trigger, text, highlight], i) => {
    const voice = `${id}.hint-${i + 1}`;
    return { trigger, text, voice, highlight };
  });
  addLine(`${id}.intro`, src.intro);
  hints.forEach((h) => addLine(h.voice, h.text));
  let successVoice;
  if (src.success) { successVoice = `${id}.success`; addLine(successVoice, src.success); }
  const lvl = {
    schemaVersion: 1,
    id,
    gameId: prefix === 'nav' ? 'drumul-lui-tup' : 'balanta-lui-martinel',
    engine: prefix === 'nav' ? 'grid-navigation' : 'number-balance',
    order: src.n,
    access: FREE_LEVELS.has(id) ? 'free' : 'plus',
    title: src.title,
    ageBand: src.band,
    grades: src.grades,
    subject: prefix === 'nav' ? 'orientare-spatiala' : src.n <= 7 ? 'numeratie' : 'adunare-egalitate',
    competencies: src.competencies.map(([ref, alignment]) => ({ ref, alignment })),
    difficulty: src.difficulty,
    pedagogy: { objective: src.objective, newConcept: src.newConcept, buildsOn: src.buildsOn },
    instruction: { text: src.intro, voice: `${id}.intro` },
    demo: src.demo,
    hints,
    success: { voice: successVoice, sticker: sticker(prefix, src.n) },
    config: null,
  };
  if (prefix === 'nav') {
    lvl.success.voice = src.map.join('').includes('H') ? 'nav.success.burrow' : 'nav.success.carrot';
    lvl.config = {
      theme: src.theme,
      map: src.map,
      control: { mode: src.mode, palette: src.palette, slots: src.slots ?? null, speakDirections: src.mode === 'direct' },
      rules: { collectAllBeforeGoal: !!src.collectAll },
    };
  } else {
    lvl.success.voice = successVoice ?? 'bal.balanced';
    lvl.config = {
      theme: 'orchard',
      unit: 'apple',
      items: src.items,
      rules: {
        weighing: src.weighing,
        dropTargets: src.dropTargets,
        freeItemsOnPans: src.exact === null ? null : { exact: src.exact },
      },
      display: { equation: src.equation, pips: src.pips },
      goal: { type: 'balance', distinctSolutions: src.distinct },
    };
  }
  return lvl;
}

const levels = [...NAV_LEVELS, ...BAL_LEVELS].map(envelope);
const curriculum = JSON.parse(readFileSync(join(ROOT, 'content/curriculum/competencies.ro.json'), 'utf8'));
const compById = new Map(curriculum.competencies.map((c) => [c.id, c]));
const STICKERS = {
  nav: ['carrot', 'burrow', 'rock', 'bush', 'butterfly'],
  bal: ['apple', 'number-block', 'scale', 'sack', 'bear-paw'],
};

// ------------------------------------------------------------------ validation
function checkText(id, label, txt) {
  for (const lang of ['ro', 'en']) {
    if (!txt?.[lang]?.trim()) err(id, `${label}: missing ${lang}`);
    if (CEDILLA.test(txt?.[lang] ?? '')) err(id, `${label}: cedilla letter in ${lang}`);
  }
  if (txt.en === txt.ro && !/^[\d—–\s.()-]+$/.test(txt.ro) && txt.ro !== '—') err(id, `${label}: en is a copy of ro`);
  if (RO_LETTERS.test(txt.en.replace(NAMES, ''))) err(id, `${label}: Romanian letter in English`);
  if (/„/.test(txt.en)) err(id, `${label}: Romanian quotation mark in English`);
}

const lineLimitFor = new Map();
for (const lvl of levels) {
  const id = lvl.id;
  for (const [label, txt] of [['title', lvl.title], ['objective', lvl.pedagogy.objective], ['newConcept', lvl.pedagogy.newConcept],
    ['buildsOn', lvl.pedagogy.buildsOn], ['instruction', lvl.instruction.text], ...lvl.hints.map((h, i) => [`hint ${i + 1}`, h.text])])
    checkText(id, label, txt);
  for (const lang of ['ro', 'en']) if ([...lvl.title[lang]].length > 28) err(id, `title longer than 28 characters (${lang})`);
  lineLimitFor.set(lvl.instruction.voice, lvl.ageBand === '3-6' ? 12 : 16);
  for (const r of lvl.competencies) {
    const c = compById.get(r.ref);
    if (!c) { err(id, `unknown competence ${r.ref}`); continue; }
    if (r.alignment === 'direct' && !c.grades.some((g) => lvl.grades.includes(g)))
      err(id, `direct link ${r.ref} to a grade the level is not tagged for`);
  }
  const [motif, bg] = lvl.success.sticker.split('/');
  if (!STICKERS[id.slice(0, 3)].includes(motif) || !['sun', 'violet', 'mint'].includes(bg)) err(id, `unknown sticker ${lvl.success.sticker}`);
  if (lvl.hints.length < 1 || lvl.hints.length > 3) err(id, 'needs 1–3 hints');
  if (lvl.engine === 'grid-navigation') {
    lintNav(lvl.config, id);
    const res = solveNav(lvl.config);
    if (!res.solvable) err(id, 'not solvable');
    else if (lvl.config.control.mode === 'program' && lvl.config.control.slots < res.facts.minCommands)
      err(id, `slots (${lvl.config.control.slots}) < minimum commands (${res.facts.minCommands})`);
    lvl.verified = res.facts;
  } else {
    lintBal(lvl.config, lvl, id);
    const res = solveBal(lvl.config);
    if (!res.solvable) err(id, `not solvable (${res.facts.solutions} of ${lvl.config.goal.distinctSolutions})`);
    lvl.verified = res.facts;
  }
}
// duplicate stickers, order gaps, free path per band
for (const prefix of ['nav', 'bal']) {
  const own = levels.filter((l) => l.id.startsWith(prefix));
  const s = own.map((l) => l.success.sticker);
  if (new Set(s).size !== s.length) warnings.push(`${prefix}: two levels share a sticker`);
  own.forEach((l, i) => { if (l.order !== i + 1) err(l.id, 'order is not gap-free'); });
  for (const band of ['3-6', '7-10']) {
    const inBand = own.filter((l) => l.ageBand === band);
    let freeRun = true;
    for (const l of inBand) {
      if (l.access === 'free' && !freeRun) warnings.push(`${l.id}: free level after a plus level in band ${band}`);
      if (l.access !== 'free') freeRun = false;
    }
    if (inBand[0]?.access !== 'free') err(inBand[0].id, `band ${band} does not start with a free level`);
  }
}
// voice lines: word limits, cedilla, caption width
for (const lang of ['ro', 'en']) {
  for (const [id, text] of Object.entries(lines[lang])) {
    const limit = lineLimitFor.get(id) ?? 16;
    if (words(text) > limit) err(id, `${lang} line has ${words(text)} words (limit ${limit})`);
    if (CEDILLA.test(text)) err(id, `${lang}: cedilla letter`);
    const w = captionWidth(text);
    if (w?.unknown) err(id, `${lang}: character ${JSON.stringify(w.unknown)} not in caption metrics`);
    else if (w && w.width > CAPTION_LIMIT) err(id, `${lang}: caption ${Math.round(w.width)} units wide (limit ${CAPTION_LIMIT})`);
  }
}
if (!METRICS) warnings.push('tools/caption-metrics.json missing: caption width not checked');
const roIds = Object.keys(lines.ro).sort().join();
if (roIds !== Object.keys(lines.en).sort().join()) errors.push('voice: ro and en id sets differ');

// ------------------------------------------------------------------ write or compare
const outputs = new Map();
for (const lvl of levels) {
  const ordered = { ...lvl };
  outputs.set(join(ROOT, 'content/levels', lvl.gameId, `${lvl.id}.json`), JSON.stringify(ordered, null, 2) + '\n');
}
for (const [lang, locale] of [['ro', 'ro-RO'], ['en', 'en-GB']])
  outputs.set(join(ROOT, `content/voice/lines.${lang}.json`), JSON.stringify({ locale, schemaVersion: 1, lines: lines[lang] }, null, 2) + '\n');

for (const w of warnings) console.warn(`warning  ${w}`);
if (errors.length) {
  for (const e of errors) console.error(`error    ${e}`);
  console.error(`\n${errors.length} error(s)`);
  process.exit(1);
}
let stale = 0;
for (const [path, text] of outputs) {
  if (mode === 'write') { mkdirSync(dirname(path), { recursive: true }); writeFileSync(path, text); continue; }
  if (!existsSync(path) || readFileSync(path, 'utf8') !== text) { console.error(`stale    ${path.slice(ROOT.length + 1)}`); stale++; }
}
for (const game of ['drumul-lui-tup', 'balanta-lui-martinel']) {
  const dir = join(ROOT, 'content/levels', game);
  if (existsSync(dir)) for (const f of readdirSync(dir))
    if (f.endsWith('.json') && !outputs.has(join(dir, f))) { console.error(`unknown  ${game}/${f}`); stale++; }
}
if (stale) { console.error(`\n${stale} file(s) out of date: run node tools/build-levels.mjs --write`); process.exit(1); }
const solved = levels.length;
console.log(`${solved} levels valid and solvable; ${Object.keys(lines.ro).length} voice lines per language${mode === 'write' ? ' (written)' : ''}`);
for (const l of levels) console.log(`  ${l.id}  ${l.access.padEnd(4)}  ${JSON.stringify(l.verified).slice(0, 110)}`);
