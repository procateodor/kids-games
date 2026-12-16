/* =========================================================
   SALVĂM CRĂCIUNUL – conținutul pedagogic al celor cinci probe
   Niveluri: 0 = pregătitoare, 1 = clasa I, 2 = a II-a, 3 = a III-a, 4 = a IV-a
   Exercițiile se GENEREAZĂ la fiecare joc, după reguli care respectă nivelul clasei;
   fiecare generator întoarce și răspunsul corect, ca verificarea să fie mereu în acord cu cerința.
   ========================================================= */
(() => {
  'use strict';
  const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const shuffle = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const fmt = n => (Math.abs(n) >= 10000 ? String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : String(n)); // 12 500 cu spațiu îngust
  const CLASSES = ['Clasa pregătitoare', 'Clasa I', 'Clasa a II-a', 'Clasa a III-a', 'Clasa a IV-a'];
  const CLASS_SHORT = ['Pregătitoare', 'Clasa I', 'Clasa a II-a', 'Clasa a III-a', 'Clasa a IV-a'];

  /* ───────── PROBA 1 – PUZZLE ─────────
     Imagini diferite pe clase: decupaje din ilustrația aventurii (coordonate relative 0..1),
     de la un detaliu mare și clar (pregătitoare) la tabloul întreg, plin de detalii (clasa a IV-a). */
  const PUZZLE = [
    { n: 2, crop: [0.0, 0.215, 0.42], name: 'Renul Fulger', hint: 'Caută întâi ochii și coarnele renului.' },
    { n: 2, crop: [0.47, 0.555, 0.42], name: 'Ilinca și cățelul Pufi', hint: 'Fața Ilincăi este sus, cățelul este jos.' },
    { n: 3, crop: [0.02, 0.36, 0.52], name: 'Moș Crăciun și spiridușul detectiv', hint: 'Lupa spiridușului este în partea de jos.' },
    { n: 4, crop: [0.27, 0.02, 0.72], name: 'Bradul fermecat și harta secretă', hint: 'Steaua căzătoare e sus, în dreapta. Harta e în dreapta, la mijloc.' },
    { n: 5, crop: [0, 0, 1], name: 'Tabloul întreg al Regatului Crăciunului', hint: 'Începe cu colțurile: sus e cerul cu stele, jos e zăpada cu urme de pași.' }
  ];

  /* ───────── PROBA 2 – POTRIVIREA EXERCIȚIILOR CU REZULTATELE ───────── */
  const MATCH_COUNT = [3, 4, 5, 6, 6];
  const MATCH_GEN = [
    // pregătitoare: adunări și scăderi 0–10, cu obiecte de numărat
    () => (Math.random() < 0.6
      ? (() => { const a = R(1, 5), b = R(1, 5); return { a, b, op: '+', txt: `${a} + ${b}`, r: a + b, pic: true }; })()
      : (() => { const a = R(3, 9), b = R(1, a - 1); return { a, b, op: '−', txt: `${a} − ${b}`, r: a - b, pic: true }; })()),
    // clasa I: 0–20 cu și fără trecere peste ordin; zeci întregi până la 100
    () => pick([
      () => { const a = R(6, 9), b = R(3, 9); return { txt: `${a} + ${b}`, r: a + b }; },
      () => { const a = R(11, 20), b = R(2, 9); return { txt: `${a} − ${b}`, r: a - b }; },
      () => { const a = R(10, 15), b = R(2, 5); return { txt: `${a} + ${b}`, r: a + b }; },
      () => { const a = R(2, 6) * 10, b = R(1, 3) * 10; return { txt: `${a} + ${b}`, r: a + b }; }
    ])(),
    // clasa a II-a: 0–100, tabla înmulțirii cu 2, 3, 4, 5, 10 și împărțirea corespunzătoare
    () => pick([
      () => { const a = R(21, 58), b = R(12, 39); return { txt: `${a} + ${b}`, r: a + b }; },
      () => { const a = R(52, 98), b = R(13, a - 20); return { txt: `${a} − ${b}`, r: a - b }; },
      () => { const a = pick([2, 3, 4, 5, 10]), b = R(2, 10); return { txt: `${a} × ${b}`, r: a * b }; },
      () => { const a = pick([2, 3, 4, 5, 10]), q = R(2, 10); return { txt: `${a * q} : ${a}`, r: q }; }
    ])(),
    // clasa a III-a: tabla înmulțirii și împărțirii, adunări/scăderi 0–1000
    () => pick([
      () => { const a = R(3, 9), b = R(3, 9); return { txt: `${a} × ${b}`, r: a * b }; },
      () => { const a = R(3, 9), q = R(3, 9); return { txt: `${a * q} : ${a}`, r: q }; },
      () => { const a = R(120, 560), b = R(110, 430); return { txt: `${a} + ${b}`, r: a + b }; },
      () => { const a = R(400, 990), b = R(105, a - 100); return { txt: `${a} − ${b}`, r: a - b }; },
      () => { const a = R(2, 9), b = R(2, 9), c = R(2, 30); return { txt: `${a} × ${b} + ${c}`, r: a * b + c }; }
    ])(),
    // clasa a IV-a: înmulțiri și împărțiri cu mai multe cifre, ordinea operațiilor, numere până la 10 000
    () => pick([
      () => { const a = R(105, 249), b = R(3, 8); return { txt: `${a} × ${b}`, r: a * b }; },
      () => { const b = R(3, 9), q = R(42, 125); return { txt: `${fmt(b * q)} : ${b}`, r: q }; },
      () => { const a = R(3, 9), q = R(4, 9), c = R(3, 9); return { txt: `(${a * q} : ${a}) × ${c}`, r: q * c }; },
      () => { const a = R(2, 6), b = R(60, 150), c = R(10, 45); return { txt: `${a} × (${b} − ${c})`, r: a * (b - c) }; },
      () => { const a = R(1200, 5600), b = R(850, 3900); return { txt: `${fmt(a)} + ${fmt(b)}`, r: a + b }; },
      () => { const a = R(5000, 9999), b = R(1250, a - 1000); return { txt: `${fmt(a)} − ${fmt(b)}`, r: a - b }; }
    ])()
  ];
  function genMatch(level) {
    const out = [], used = new Set(), want = MATCH_COUNT[level];
    for (let g = 0; out.length < want && g < 2000; g++) {
      const e = MATCH_GEN[level]();
      if (used.has(e.r) || e.r < 0) continue; // rezultate distincte: fiecare exercițiu are un singur rezultat potrivit
      used.add(e.r); out.push({ ...e, id: out.length, rtxt: fmt(e.r) });
    }
    return out;
  }

  /* ───────── PROBA 3 – HARTA INDICIILOR ─────────
     Satul este așezat pe o rețea de 5 coloane (A–E) × 4 rânduri (1–4). Nordul este sus. */
  const COLS = ['A', 'B', 'C', 'D', 'E'];
  const PLACES = [
    { id: 'padure', c: 0, r: 0, name: 'pădurea de brazi', the: 'pădurea de brazi', of: 'pădurii de brazi', kind: 'natura' },
    { id: 'moara', c: 1, r: 0, name: 'moara de apă', the: 'moara de apă', of: 'morii de apă', kind: 'cladire', river: true },
    { id: 'turn', c: 2, r: 0, name: 'turnul cu ceas', the: 'turnul cu ceas', of: 'turnului cu ceas', kind: 'cladire' },
    { id: 'pestera', c: 3, r: 0, name: 'Peștera de Gheață', the: 'Peștera de Gheață', of: 'Peșterii de Gheață', kind: 'natura' },
    { id: 'atelier', c: 4, r: 0, name: 'atelierul Moșului', the: 'atelierul Moșului', of: 'atelierului Moșului', kind: 'cladire', smoke: true },
    { id: 'casaRosie', c: 0, r: 1, name: 'casa roșie', the: 'casa roșie', of: 'casei roșii', kind: 'casa', color: 'roșu', smoke: true },
    { id: 'scoala', c: 1, r: 1, name: 'școala', the: 'școala', of: 'școlii', kind: 'cladire', river: true },
    { id: 'fantana', c: 2, r: 1, name: 'fântâna', the: 'fântâna', of: 'fântânii', kind: 'loc' },
    { id: 'brutarie', c: 3, r: 1, name: 'brutăria', the: 'brutăria', of: 'brutăriei', kind: 'cladire', smoke: true },
    { id: 'casaAlbastra', c: 4, r: 1, name: 'casa albastră', the: 'casa albastră', of: 'casei albastre', kind: 'casa', color: 'albastru' },
    { id: 'lac', c: 0, r: 2, name: 'lacul înghețat', the: 'lacul înghețat', of: 'lacului înghețat', kind: 'natura' },
    { id: 'pod', c: 1, r: 2, name: 'podul de lemn', the: 'podul de lemn', of: 'podului de lemn', kind: 'loc', river: true },
    { id: 'brad', c: 2, r: 2, name: 'Bradul Fermecat', the: 'Bradul Fermecat', of: 'Bradului Fermecat', kind: 'loc' },
    { id: 'jucarii', c: 3, r: 2, name: 'magazinul de jucării', the: 'magazinul de jucării', of: 'magazinului de jucării', kind: 'cladire' },
    { id: 'casaVerde', c: 4, r: 2, name: 'casa verde', the: 'casa verde', of: 'casei verzi', kind: 'casa', color: 'verde', smoke: true },
    { id: 'casaGalbena', c: 0, r: 3, name: 'casa galbenă', the: 'casa galbenă', of: 'casei galbene', kind: 'casa', color: 'galben' },
    { id: 'grajd', c: 1, r: 3, name: 'grajdul renilor', the: 'grajdul renilor', of: 'grajdului renilor', kind: 'cladire', river: true },
    { id: 'posta', c: 2, r: 3, name: 'oficiul poștal', the: 'oficiul poștal', of: 'oficiului poștal', kind: 'cladire', smoke: true },
    { id: 'sanie', c: 3, r: 3, name: 'sania Moșului', the: 'sania Moșului', of: 'saniei Moșului', kind: 'loc' },
    { id: 'casaMov', c: 4, r: 3, name: 'casa mov', the: 'casa mov', of: 'casei mov', kind: 'casa', color: 'mov', smoke: true }
  ];
  const HOUSES = PLACES.filter(p => p.kind === 'casa');
  const at = (c, r) => PLACES.find(p => p.c === c && p.r === r);
  // obiectele ascunse găsite la fiecare pas (urmele lui Morozel)
  const FINDS = [
    { id: 'manusa', name: 'o mănușă albastră de gheață' }, { id: 'clopotel', name: 'un clopoțel de argint' },
    { id: 'fular', name: 'un fular cu fulgi de nea' }, { id: 'cheie', name: 'o cheiță aurie' },
    { id: 'felinar', name: 'un felinar cu lumină rece' }, { id: 'urme', name: 'urme mici de pași înghețați' }
  ];

  /** Generează traseul cu indicii. Fiecare indiciu are UN SINGUR loc care îl respectă (verificat aici). */
  function genMap(level) {
    const steps = [3, 3, 4, 4, 5][level];
    // numerele caselor, diferite la fiecare joc
    const numbers = {};
    const pool = level <= 1 ? shuffle(Array.from({ length: 14 }, (_, i) => i + 6)) : level === 2 ? shuffle(Array.from({ length: 80 }, (_, i) => i + 12)) : shuffle(Array.from({ length: 800 }, (_, i) => i + 105));
    HOUSES.forEach((h, i) => { numbers[h.id] = pool[i]; });
    const used = new Set(['pestera']);
    const free = () => PLACES.filter(p => !used.has(p.id));
    const makers = {
      // vizual: imaginea locului (pentru cei care încă nu citesc)
      picture: () => { const p = pick(free().filter(x => x.kind !== 'natura' || x.id === 'lac')); return { target: p, text: `Găsiți pe hartă locul din imagine: ${p.name}.`, picture: p.id }; },
      color: () => { const p = pick(free().filter(x => x.kind === 'casa')); if (!p) return null; return { target: p, text: `Mergeți la casa cu acoperișul ${p.color.toUpperCase()}.`, color: p.color }; },
      side: () => {
        // „în dreapta X” = locul vecin, pe același rând, la dreapta lui X
        const p = pick(free()); const dir = p.c > 0 && (p.c === 4 || Math.random() < 0.5) ? 'dreapta' : 'stânga';
        const ref = dir === 'dreapta' ? at(p.c - 1, p.r) : at(p.c + 1, p.r);
        return { target: p, text: `Indiciul se află imediat în ${dir} ${ref.of}, pe același rând.`, ref: ref.id };
      },
      number: () => {
        const p = pick(free().filter(x => x.kind === 'casa')); if (!p) return null; const n = numbers[p.id];
        let ex;
        if (level === 1) { const a = R(2, n - 2); ex = Math.random() < 0.7 ? `${a} + ${n - a}` : `${n + a} − ${a}`; }
        else if (level === 2) { const fs = [2, 3, 4, 5, 10].filter(f => n % f === 0 && n / f <= 10); if (fs.length && Math.random() < 0.6) { const f = pick(fs); ex = `${f} × ${n / f}`; } else { const b = R(5, 30); ex = `${n + b} − ${b}`; } }
        else if (level === 3) { const b = R(30, 300); ex = `${n + b} − ${b}`; if (Math.random() < 0.5) { const a = R(50, n - 20); ex = `${a} + ${n - a}`; } }
        else { const k = R(3, 9), q = Math.floor(n / k), rest = n - k * q; ex = rest ? `${k} × ${q} + ${rest}` : `${k} × ${q}`; }
        return { target: p, text: `Pe casa căutată scrie numărul care este rezultatul: ${ex}.`, numbers: true };
      },
      compass: () => {
        const dirs = [['nord', 0, -1], ['sud', 0, 1], ['est', 1, 0], ['vest', -1, 0]];
        for (let g = 0; g < 40; g++) { const p = pick(free()); const [nm, dc, dr] = pick(dirs); const ref = at(p.c - dc, p.r - dr); if (ref) return { target: p, text: `Indiciul se află la ${nm} de ${ref.the}, în pătrățelul vecin.`, compass: true }; }
        return null;
      },
      coord: () => { const p = pick(free()); return { target: p, text: `Mergeți în pătrățelul ${COLS[p.c]}${p.r + 1}: coloana ${COLS[p.c]}, rândul ${p.r + 1}.`, grid: true }; },
      coordCalc: () => {
        const p = pick(free()); const row = p.r + 1;
        const rowEx = pick([() => { const a = R(2, 6); return `${a * row} : ${a}`; }, () => { const b = R(2, 9); return `${row + b} − ${b}`; }])();
        const colTxt = `${['prima', 'a doua', 'a treia', 'a patra', 'a cincea'][p.c]} literă din alfabet`;
        return { target: p, text: `Coloana este ${colTxt}, iar rândul este rezultatul: ${rowEx}.`, grid: true };
      },
      path: () => {
        const starts = PLACES.filter(x => x.id === 'fantana' || x.id === 'brad' || x.id === 'posta' || x.id === 'scoala');
        for (let g = 0; g < 60; g++) {
          const s = pick(starts), dc = R(-2, 2), dr = R(-2, 2); if (!dc && !dr) continue;
          const t = at(s.c + dc, s.r + dr); if (!t || used.has(t.id)) continue;
          const parts = []; if (dc) parts.push(`${Math.abs(dc)} ${Math.abs(dc) === 1 ? 'pătrățel' : 'pătrățele'} spre ${dc > 0 ? 'est' : 'vest'}`); if (dr) parts.push(`${Math.abs(dr)} ${Math.abs(dr) === 1 ? 'pătrățel' : 'pătrățele'} spre ${dr > 0 ? 'sud' : 'nord'}`);
          return { target: t, text: `Porniți de la ${s.the} (${COLS[s.c]}${s.r + 1}). Mergeți ${parts.join(', apoi ')}.`, grid: true, compass: true };
        }
        return null;
      },
      logic: () => {
        // condiții care, împreună, lasă un singur loc
        const conds = [
          ['are fum pe coș', p => !!p.smoke], ['nu are fum pe coș', p => !p.smoke],
          ['este o casă', p => p.kind === 'casa'], ['nu este o casă', p => p.kind !== 'casa'],
          ['se află în jumătatea de sus a hărții', p => p.r <= 1], ['se află în jumătatea de jos a hărții', p => p.r >= 2],
          ['este pe malul râului', p => !!p.river], ['nu este pe marginea hărții', p => p.c > 0 && p.c < 4 && p.r > 0 && p.r < 3],
          ['se află în coloana C', p => p.c === 2], ['se află la est de Bradul Fermecat', p => p.c > 2], ['se află la vest de Bradul Fermecat', p => p.c < 2]
        ];
        for (let g = 0; g < 400; g++) {
          const picked = shuffle(conds).slice(0, 3);
          const ok = PLACES.filter(p => picked.every(([, f]) => f(p)));
          if (ok.length === 1 && !used.has(ok[0].id)) return { target: ok[0], text: `Locul căutat ${picked.map(c => c[0]).join(', ')}.`, logic: true, conds: picked.map(c => c[0]), checks: picked.map(c => c[1]) };
        }
        return null;
      }
    };
    const plan = [
      ['picture', 'color', 'picture'],
      ['number', 'side', 'color'],
      ['number', 'compass', 'side', 'color'],
      ['coord', 'number', 'coordCalc', 'compass'],
      ['path', 'number', 'coordCalc', 'logic', 'path']
    ][level].slice(0, steps - 1);
    const out = [];
    for (const kind of plan) {
      let s = null;
      for (let g = 0; g < 50 && !s; g++) { const c = makers[kind](); if (c && !used.has(c.target.id) && unique(c, numbers)) s = c; }
      if (!s) s = makers.picture();
      used.add(s.target.id); out.push({ ...s, kind });
    }
    // ultimul pas: urmele duc mereu la Peștera de Gheață, ascunzătoarea lui Morozel
    const pe = PLACES.find(p => p.id === 'pestera');
    out.push({ target: pe, kind: 'final', text: level === 0 ? 'Urmele duc spre Peștera de Gheață. Găsiți peștera!' : level <= 2 ? 'Ultimul indiciu: urmele de gheață duc spre peștera din nordul satului.' : 'Ultimul indiciu: urmele înghețate duc spre locul aflat imediat la est de turnul cu ceas.', picture: level === 0 ? 'pestera' : null });
    const finds = shuffle(FINDS);
    out.forEach((s, i) => { s.find = finds[i % finds.length]; });
    return { steps: out, numbers, showGrid: level >= 3, showNumbers: level >= 1 && level <= 4 };
  }
  /** Control: verifică dacă un indiciu se potrivește cu exact un loc (exceptând pașii aleatorii verificați prin construcție). */
  function unique(step) {
    if (step.kind === 'side' || step.kind === 'compass' || step.kind === 'coord' || step.kind === 'coordCalc' || step.kind === 'path' || step.kind === 'number' || step.kind === 'picture') return true; // determinate geometric/numeric
    if (step.kind === 'color') return PLACES.filter(p => p.color === step.target.color).length === 1;
    if (step.kind === 'logic') return true;
    return true;
  }

  /* ───────── PROBA 4 – ORDINEA CORECTĂ (baloanele salvatoare) ───────── */
  const TIMER = [120, 100, 90, 80, 75];
  const WORDS_DISTINCT = ['brad', 'cadou', 'fulg', 'glob', 'lumânare', 'nucă', 'omăt', 'ren', 'turtă', 'colind', 'măr', 'iarnă', 'patine', 'zăpadă', 'vâsc'];
  const WORDS_S = ['sanie', 'stea', 'sac', 'soare', 'sobă', 'schi', 'sufleu', 'sirop'];
  const ro = (a, b) => a.localeCompare(b, 'ro');
  function genOrder(level) {
    const distinctNums = (k, lo, hi) => { const s = new Set(); while (s.size < k) s.add(R(lo, hi)); return [...s]; };
    const rules = {
      size: () => { const sizes = shuffle([0.55, 0.72, 0.88, 1.05]).slice(0, level === 0 ? 3 : 4); return { rule: 'Atingeți cadourile de la cel mai MIC la cel mai MARE.', short: 'de la mic la mare', items: sizes.map(s => ({ kind: 'gift', size: s, value: s, label: '' })), cmp: (a, b) => a.value - b.value, why: 'Caută cadoul cel mai mic dintre cele rămase.' }; },
      dots: () => ({ rule: 'Atingeți baloanele în ordine: o steluță, două, trei, patru.', short: '1 → 4 steluțe', items: [1, 2, 3, 4].map(n => ({ kind: 'dots', value: n, label: '' })), cmp: (a, b) => a.value - b.value, why: 'Numără steluțele. Care balon are cele mai puține?' }),
      asc: (k, lo, hi) => () => ({ rule: 'Atingeți numerele de la cel mai MIC la cel mai MARE.', short: 'crescător', items: distinctNums(k, lo, hi).map(v => ({ kind: 'num', value: v, label: fmt(v) })), cmp: (a, b) => a.value - b.value, why: 'Compară întâi numărul de cifre, apoi cifra cea mai din stânga.' }),
      desc: (k, lo, hi) => () => ({ rule: 'Atingeți numerele de la cel mai MARE la cel mai MIC.', short: 'descrescător', items: distinctNums(k, lo, hi).map(v => ({ kind: 'num', value: v, label: fmt(v) })), cmp: (a, b) => b.value - a.value, why: 'Caută cel mai mare număr dintre cele rămase.' }),
      groups: () => ({ rule: 'Atingeți baloanele după numărul de clopoței: de la cele mai puține la cele mai multe.', short: 'număr de obiecte', items: distinctNums(5, 1, 9).map(v => ({ kind: 'bells', value: v, label: '' })), cmp: (a, b) => a.value - b.value, why: 'Numără clopoțeii din fiecare balon.' }),
      even: () => {
        const ev = new Set(); while (ev.size < 4) ev.add(R(5, 49) * 2);
        const od = new Set(); while (od.size < 3) od.add(R(5, 49) * 2 + 1);
        return { rule: 'Atingeți DOAR numerele PARE, de la cel mai mic la cel mai mare.', short: 'numere pare, crescător', items: [...[...ev].map(v => ({ kind: 'num', value: v, label: String(v) })), ...[...od].map(v => ({ kind: 'num', value: v, label: String(v), trap: true }))], cmp: (a, b) => a.value - b.value, why: 'Numerele pare se termină în 0, 2, 4, 6 sau 8.', trapWhy: 'Acesta este un număr impar: nu face parte din șir.' };
      },
      ops: (k, gen) => () => {
        const s = new Map(); for (let g = 0; s.size < k && g < 500; g++) { const e = gen(); if (!s.has(e.r)) s.set(e.r, e); }
        return { rule: 'Calculați și atingeți operațiile de la REZULTATUL cel mai mic la cel mai mare.', short: 'după rezultat, crescător', items: [...s.values()].map(e => ({ kind: 'op', value: e.r, label: e.txt })), cmp: (a, b) => a.value - b.value, why: 'Calculează rezultatul fiecărui balon, apoi alege-l pe cel mai mic.' };
      },
      alpha: (list, k) => () => ({ rule: 'Atingeți cuvintele în ordine alfabetică.', short: 'ordine alfabetică', items: shuffle(list).slice(0, k).map(w => ({ kind: 'word', value: w, label: w })), cmp: (a, b) => ro(a.value, b.value), why: 'Compară prima literă; dacă este aceeași, compară a doua literă.' }),
      fractions: () => { const d = pick([6, 8, 10]); const nums = shuffle(Array.from({ length: d - 1 }, (_, i) => i + 1)).slice(0, 5); return { rule: `Atingeți fracțiile de la cea mai MICĂ la cea mai MARE.`, short: 'fracții, crescător', items: nums.map(n => ({ kind: 'frac', value: n / d, label: `${n}/${d}`, num: n, den: d })), cmp: (a, b) => a.value - b.value, why: 'Când numitorii sunt egali, este mai mică fracția cu numărătorul mai mic.' }; },
      bigNums: () => {
        const base = R(10, 98) * 1000 + R(100, 999); const digits = String(base).split('');
        const vars = new Set([base]); for (let g = 0; vars.size < 6 && g < 200; g++) { const d = [...digits]; const i = R(0, d.length - 1), j = R(0, d.length - 1); [d[i], d[j]] = [d[j], d[i]]; if (d[0] !== '0') vars.add(+d.join('')); if (Math.random() < 0.3) vars.add(base + R(1, 9) * 100000); }
        return { rule: 'Atingeți numerele de la cel mai MIC la cel mai MARE. Atenție: au aceleași cifre!', short: 'crescător', items: [...vars].slice(0, 6).map(v => ({ kind: 'num', value: v, label: fmt(v) })), cmp: (a, b) => a.value - b.value, why: 'Compară numărul de cifre, apoi cifrele de la stânga la dreapta.' };
      }
    };
    const opsL3 = () => pick([() => { const a = R(2, 9), b = R(2, 9); return { txt: `${a} × ${b}`, r: a * b }; }, () => { const a = R(2, 9), q = R(2, 9); return { txt: `${a * q} : ${a}`, r: q }; }])();
    const opsL4 = () => pick([() => { const a = R(2, 9), b = R(2, 9), c = R(2, 20); return { txt: `${a} × ${b} + ${c}`, r: a * b + c }; }, () => { const a = R(3, 9), q = R(3, 9), c = R(2, 9); return { txt: `(${a * q} : ${a}) × ${c}`, r: q * c }; }, () => { const b = R(2, 9), c = R(2, 9), a = R(b * c + 5, b * c + 60); return { txt: `${a} − ${b} × ${c}`, r: a - b * c }; }])();
    const byLevel = [
      [rules.size, rules.dots],
      [rules.asc(5, 0, 20), rules.desc(5, 0, 20), rules.groups],
      [rules.asc(5, 100, 999), rules.even, rules.desc(5, 10, 99)],
      [rules.ops(5, opsL3), rules.alpha(WORDS_DISTINCT, 5), rules.asc(5, 1000, 9999)],
      [rules.bigNums, rules.ops(6, opsL4), rules.fractions, rules.alpha(WORDS_S, 6)]
    ][level];
    const r = pick(byLevel)();
    const targets = r.items.filter(i => !i.trap).sort(r.cmp);
    r.items = shuffle(r.items).map((it, k) => ({ ...it, id: k }));
    r.order = targets.map(t => r.items.find(i => i.label === t.label && i.value === t.value && !i.trap).id);
    r.time = TIMER[level];
    return r;
  }

  /* ───────── PROBA 5 – SCRISOAREA FINALĂ (fragmentele, în ordinea corectă) ───────── */
  const LETTERS = [
    { parts: ['Dragi copii,', 'eu am ascuns steaua.', 'Vreți să fim prieteni?'], sign: 'Morozel', pics: ['hello', 'star', 'hearts'] },
    { parts: ['Dragi copii,', 'Eu sunt Morozel.', 'Eu am ascuns steaua.', 'Vreți să fim prieteni?'], sign: 'Morozel' },
    { parts: ['Dragi copii,', 'Vă scrie Morozel, spiridușul de gheață.', 'Eu am luat Steaua de Aur din vârful bradului.', 'Nu am vrut să stric Crăciunul. Mă simțeam singur.', 'Cu drag, Morozel'] },
    { parts: ['Dragi copii,', 'Vă scrie Morozel, spiridușul care locuiește în Peștera de Gheață.', 'În noaptea de Ajun am luat Steaua de Aur din vârful Bradului Fermecat.', 'Nu am vrut să stric Crăciunul, ci doar să fiu și eu văzut.', 'Acum înțeleg că prietenia nu se câștigă ascunzând lucruri, ci cerând-o cu sinceritate.', 'Cu drag și cu părere de rău, Morozel'] },
    { parts: ['Dragi copii,', 'Vă scriu pentru că v-am urmărit pașii prin toate cele cinci probe.', 'Mai întâi, vreau să recunosc că eu am ascuns Steaua de Aur.', 'Apoi, vreau să vă spun de ce: mă simțeam singur și credeam că, fără stea, cineva mă va observa.', 'Datorită vouă, am înțeles că prietenia se oferă și se cere cu sinceritate.', 'De aceea, vă dau înapoi steaua: o veți găsi sub ramurile Bradului Fermecat.', 'Cu recunoștință, Morozel'] }
  ];
  const LETTER_HINTS = [
    'O scrisoare începe cu salutul. Apoi Morozel ne spune ce a făcut, iar la final ne întreabă ceva.',
    'Scrisoarea începe cu salutul. Apoi Morozel se prezintă, spune ce a făcut și ne pune o întrebare.',
    'Ordinea unei scrisori: salutul, cine scrie, ce s-a întâmplat, de ce, încheierea și semnătura.',
    'Gândește-te la ordinea unei scrisori: adresarea, prezentarea, întâmplarea, explicația, ce a înțeles autorul, încheierea.',
    'Urmărește cuvintele de legătură: „Mai întâi”, „Apoi”, „Datorită vouă”, „De aceea”. Încheierea și semnătura sunt la final.'
  ];

  window.CONTENT = { CLASSES, CLASS_SHORT, PUZZLE, genMatch, MATCH_COUNT, PLACES, COLS, HOUSES, FINDS, genMap, genOrder, TIMER, LETTERS, LETTER_HINTS, fmt, shuffle, pick, R };
})();
