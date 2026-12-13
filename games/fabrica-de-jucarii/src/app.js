/* =========================================================
   FABRICA DE JUCĂRII 2.0 – CRED ÎN EDUCAȚIE
   Structură:
   1. Date: ateliere, replici, insigne, jucării
   2. Stare și salvare (localStorage)
   3. Sunet (Web Audio API, fără fișiere externe) și citire cu voce tare
   4. Fabrica: scena, atelierele, progresul
   5. Atelierul: alegerea sarcinilor și adaptarea
   6. Tipurile de sarcini (alegere, scriere, ordonare, asociere, sortare,
      completare, modele, puzzle, construcție, creație)
   7. Trage și plasează (mouse, touch, tastatură)
   8. Recompense: puncte, jucării, steluțe, insigne, vitrina
   9. Final, joc nou, comenzi
   ========================================================= */
(() => {
  'use strict';

  /* ───────────────────────── 1. DATE ───────────────────────── */
  const BANK = window.FABRICA_TASKS;
  const ART = window.ART;
  const STORE_KEY = 'fabrica-cred-v2';
  const SESSION_LEN = 5; // sarcini într-o vizită la atelier
  const LEVELS = ['Clasa pregătitoare', 'Clasele I–II', 'Clasele III–IV'];

  const WS = [
    { k: 'num', name: 'Atelierul numerelor', icon: '🔢', elf: 'Spiridușul Matematician', bg: '#e7f1df', part: 'Mașinăria de daruri', comp: 'c-gears', pos: [50, 42],
      greet: ['Numerele sunt prietenii mei!', 'Hai să calculăm împreună!'], right: ['Socoteală perfectă!', 'Exact! Ești un as al numerelor!'] },
    { k: 'cuv', name: 'Atelierul cuvintelor', icon: '📖', elf: 'Spiridușul Povestitor', bg: '#fbe5df', part: 'Firma luminoasă', comp: 'c-sign', pos: [50, 10],
      greet: ['Cuvintele sunt magice!', 'Spune-mi o poveste!'], right: ['Ce frumos ai ales cuvintele!', 'Bravo, ai ureche de poet!'] },
    { k: 'ist', name: 'Atelierul istețimii', icon: '💡', elf: 'Spiridușul Inventator', bg: '#e5edf7', part: 'Banda transportoare', comp: 'c-belt', pos: [50, 91],
      greet: ['Gândim, deci reușim!', 'Fiecare enigmă are o cheie!'], right: ['Genial! Ai găsit cheia!', 'Ce minte isteață!'] },
    { k: 'cre', name: 'Atelierul creativ', icon: '🎨', elf: 'Spiridușul Artist', bg: '#fff0c9', part: 'Mașina de pictat', comp: 'c-paint', pos: [70, 60],
      greet: ['Creează ce simți!', 'Imaginația nu are limite!'], right: ['Ce idee minunată!', 'O adevărată operă de artă!'] },
    { k: 'des', name: 'Atelierul descoperirilor', icon: '🌿', elf: 'Spiridușul Naturii', bg: '#e9e2f5', part: 'Bradul fermecat', comp: 'c-tree', pos: [87, 45],
      greet: ['Natura ne învață mereu!', 'Protejăm ce iubim!'], right: ['Ești un adevărat explorator!', 'Exact! Natura îți mulțumește!'] }
  ];
  const WSK = Object.fromEntries(WS.map(w => [w.k, w]));

  const SAY = {
    wrong: ['Nu-i nimic, greșelile ne ajută să învățăm!', 'Aproape! Hai să ne mai uităm o dată.', 'Încă o încercare – știu că poți!'],
    hint: ['Uite un indiciu care te poate ajuta:', 'Hai să ne gândim împreună:'],
    simple: ['Am făcut sarcina puțin mai simplă. Încearcă din nou!', 'Uite, te ajut cu o parte. Restul e al tău!'],
    reveal: ['Uite cum se rezolvă. Data viitoare va fi mai ușor!', 'Am învățat ceva nou împreună. Asta contează!'],
    harder: ['Ai răspuns perfect! Urmează o provocare mai grea! 🏔️', 'Ești pregătit pentru ceva mai greu? Sigur că da!'],
    easier: ['Hai să facem următoarea sarcină puțin mai prietenoasă.'],
    creative: ['Ce idee minunată! Spiridușii o vor folosi în fabrică.', 'Imaginația ta pune fabrica în mișcare!']
  };
  const TYPE_LABEL = { choice: '❓ Alege', odd: '🔎 Găsește intrusul', text: '✏️ Scrie răspunsul', order: '🔢 Ordonează', match: '🔗 Asociază',
    sort: '🗂️ Sortează', fill: '🔤 Completează cuvântul', pattern: '🧱 Construiește modelul', puzzle: '🧩 Puzzle', build: '🛠️ Construiește', open: '🎨 Provocare creativă' };
  const DIFF_LABEL = ['', '⭐ ușor', '⭐⭐ mediu', '⭐⭐⭐ provocare'];
  const TOYS = ['🧸', '🚂', '🪀', '🪁', '🎲', '🧩', '🚗', '🤖', '🪆', '⚽', '🛷', '🎨', '🥁', '🎺', '🪅', '🚀', '🎠', '🛴', '🏀', '🎯', '🚁', '🦄', '🎸', '🪃'];
  const BADGES = [
    { id: 'num', icon: '🔢', name: 'Maestrul numerelor', desc: 'Ai terminat Atelierul numerelor.' },
    { id: 'cuv', icon: '📖', name: 'Povestitor iscusit', desc: 'Ai terminat Atelierul cuvintelor.' },
    { id: 'ist', icon: '💡', name: 'Inventator genial', desc: 'Ai terminat Atelierul istețimii.' },
    { id: 'cre', icon: '🎨', name: 'Artist curajos', desc: 'Ai terminat Atelierul creativ.' },
    { id: 'des', icon: '🌿', name: 'Explorator al naturii', desc: 'Ai terminat Atelierul descoperirilor.' },
    { id: 'streak5', icon: '⚡', name: 'Seria de aur', desc: '5 răspunsuri corecte din prima, la rând.' },
    { id: 'brave', icon: '💪', name: 'Nu renunț!', desc: 'Ai rezolvat o sarcină după mai multe încercări.' },
    { id: 'nohint', icon: '🦉', name: 'Fără indicii', desc: 'Ai terminat un atelier fără niciun indiciu.' },
    { id: 'hard3', icon: '🏔️', name: 'Provocare acceptată', desc: 'Ai rezolvat 3 provocări grele.' },
    { id: 'collector', icon: '🧸', name: 'Colecționar', desc: 'Ai adunat 12 jucării diferite.' },
    { id: 'stars', icon: '🌟', name: 'Constelație', desc: 'Ai câte 3 steluțe în toate atelierele.' },
    { id: 'factory', icon: '🏭', name: 'Fabrica pornită', desc: 'Ai terminat toate cele cinci ateliere.' }
  ];

  // identificator stabil pentru fiecare sarcină: atelier-nivel-poziție
  for (const k of Object.keys(BANK)) BANK[k].forEach((lvl, l) => lvl.forEach((t, i) => { t.id = `${k}-${l}-${i}`; }));
  const taskById = id => { const [k, l, i] = id.split('-'); return BANK[k] && BANK[k][+l] && BANK[k][+l][+i]; };

  /* ───────────────────────── utilitare ───────────────────────── */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const shuffle = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[.,!?;:„”"']/g, '').replace(/\s+/g, ' ').trim();
  const de = n => ((n % 100 === 0 && n !== 0) || n % 100 >= 20 ? 'de ' : '');
  const pts = n => `${n} ${de(n)}${n === 1 ? 'punct' : 'puncte'}`;
  const isEmoji = s => /^\p{Extended_Pictographic}/u.test(s) && [...s].length <= 12 && !/[a-zăâîșț]/i.test(s);
  const reducedMotion = () => document.body.classList.contains('reduce-motion');
  function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }

  /* ───────────────────────── 2. STARE ───────────────────────── */
  const freshGame = level => ({
    level, points: 0, finale: false, streak: 0, gameToys: [],
    ws: Object.fromEntries(WS.map(w => [w.k, { done: false, stars: 0, sess: null }])),
    used: {}
  });
  const load = () => { try { return JSON.parse(localStorage.getItem(STORE_KEY)) || null; } catch { return null; } };
  let S = load();
  if (!S || !S.game) {
    S = {
      name: '', intro: false, game: freshGame(2), toys: {}, badges: {}, hardSolved: 0, gamesDone: 0,
      settings: { sound: true, music: false, reduce: matchMedia('(prefers-reduced-motion: reduce)').matches }
    };
  }
  const G = () => S.game;
  const save = () => { try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); } catch { /* mod privat */ } };

  /* ───────────────────────── 3. SUNET ───────────────────────── */
  const Sound = (() => {
    let ctx = null, master = null, musicGain = null, timer = null, next = 0, step = 0;
    const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
    function ensure() {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
        master = ctx.createGain(); master.gain.value = 0.85;
        const comp = ctx.createDynamicsCompressor(); master.connect(comp); comp.connect(ctx.destination);
        musicGain = ctx.createGain(); musicGain.gain.value = 0; musicGain.connect(master);
      }
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    }
    function tone(freq, t, dur, type = 'sine', vol = 0.15, out = master) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05);
    }
    const bell = (m, t, dur = 1, vol = 0.12, out = master) => { tone(mtof(m), t, dur, 'sine', vol, out); tone(mtof(m) * 2.01, t, dur * 0.5, 'sine', vol * 0.3, out); };
    const FX = {
      tap: t => tone(1250, t, 0.05, 'triangle', 0.06),
      drop: t => { tone(520, t, 0.08, 'triangle', 0.08); tone(780, t + 0.05, 0.08, 'triangle', 0.06); },
      right: t => { [72, 76, 79].forEach(m => bell(m, t, 1.2, 0.12)); [84, 88, 91].forEach((m, i) => bell(m, t + 0.12 + i * 0.07, 0.5, 0.06)); },
      wrong: t => { tone(mtof(62), t, 0.2, 'triangle', 0.1); tone(mtof(59), t + 0.15, 0.3, 'triangle', 0.1); },
      hint: t => { bell(79, t, 0.5, 0.07); bell(84, t + 0.1, 0.6, 0.07); },
      toy: t => [76, 81, 88].forEach((m, i) => bell(m, t + i * 0.06, 0.5, 0.07)),
      done: t => { [[67, 0], [72, 0.14], [76, 0.28], [79, 0.42], [84, 0.6]].forEach(([m, d]) => { tone(mtof(m), t + d, 0.3, 'triangle', 0.12); bell(m + 12, t + d, 0.5, 0.05); }); [72, 76, 79, 84].forEach(m => bell(m, t + 0.8, 1.8, 0.1)); },
      machine: t => { for (let i = 0; i < 6; i++) tone(180 + i * 40, t + i * 0.07, 0.12, 'square', 0.03); bell(88, t + 0.5, 0.8, 0.08); },
      finale: t => { [60, 64, 67, 72, 76, 79, 84].forEach((m, i) => bell(m, t + i * 0.1, 1.6, 0.1)); [72, 76, 79, 84].forEach(m => bell(m, t + 0.9, 2.5, 0.1)); }
    };
    // „Jingle Bells” (James Lord Pierpont, 1857 – domeniu public), în stil cutie muzicală
    const A = [[64, 1], [64, 1], [64, 2], [64, 1], [64, 1], [64, 2], [64, 1], [67, 1], [60, 1.5], [62, 0.5], [64, 4],
      [65, 1], [65, 1], [65, 1.5], [65, 0.5], [65, 1], [64, 1], [64, 1], [64, 0.5], [64, 0.5], [64, 1], [62, 1], [62, 1], [64, 1], [62, 2], [67, 2],
      [64, 1], [64, 1], [64, 2], [64, 1], [64, 1], [64, 2], [64, 1], [67, 1], [60, 1.5], [62, 0.5], [64, 4],
      [65, 1], [65, 1], [65, 1.5], [65, 0.5], [65, 1], [64, 1], [64, 1], [64, 0.5], [64, 0.5], [67, 1], [67, 1], [65, 1], [62, 1], [60, 4], [0, 4]];
    const beat = 0.34;
    function schedule() {
      while (next < ctx.currentTime + 0.5) {
        const [m, d] = A[step % A.length];
        if (m) bell(m + 12, next, d * beat + 0.6, 0.07, musicGain);
        if (step % 4 === 0 && m) tone(mtof(m - 12), next, 0.8, 'sine', 0.04, musicGain);
        next += d * beat; step++;
      }
    }
    return {
      unlock() { if (S.settings.sound) ensure(); },
      play(name) { if (!S.settings.sound || !ensure()) return; try { FX[name](ctx.currentTime); } catch { /* fără sunet */ } },
      music(on) {
        if (!on) { if (timer) { clearInterval(timer); timer = null; } if (musicGain) musicGain.gain.setTargetAtTime(0, ctx.currentTime, 0.2); return; }
        if (!ensure()) return;
        musicGain.gain.setTargetAtTime(0.8, ctx.currentTime, 0.4);
        if (!timer) { next = ctx.currentTime + 0.1; step = 0; timer = setInterval(schedule, 150); schedule(); }
      }
    };
  })();

  const Voice = (() => {
    const synth = window.speechSynthesis;
    let voice = null;
    const find = () => { if (!synth) return; voice = synth.getVoices().find(v => /^ro(-|_|$)/i.test(v.lang)) || null; };
    if (synth) { find(); synth.addEventListener?.('voiceschanged', find); }
    return {
      available: () => !!synth && (synth.getVoices().length === 0 || !!voice),
      speak(text, btn) {
        if (!synth) return;
        if (synth.speaking) { synth.cancel(); btn?.classList.remove('speaking'); return; }
        const u = new SpeechSynthesisUtterance(text.replace(/\p{Extended_Pictographic}/gu, ' ').replace(/_{2,}/g, 'ceva'));
        u.lang = 'ro-RO'; if (voice) u.voice = voice; u.rate = 0.9; u.pitch = 1.05;
        btn?.classList.add('speaking'); u.onend = u.onerror = () => btn?.classList.remove('speaking');
        synth.speak(u);
      },
      stop() { if (synth) synth.cancel(); }
    };
  })();

  /* ───────────────────────── 4. FABRICA ───────────────────────── */
  const sceneWrap = $('#scene');
  sceneWrap.innerHTML = ART.scene();
  $('#introSanta').innerHTML = ART.santa();
  $('#finaleSanta').innerHTML = ART.santa();
  $('#santaMini').innerHTML = ART.santa();

  function doneCount() { return WS.filter(w => G().ws[w.k].done).length; }

  function renderScene() {
    const n = doneCount();
    WS.forEach(w => $('#' + w.comp, sceneWrap).classList.toggle('on', G().ws[w.k].done));
    $$('.bulb', sceneWrap).forEach((b, i) => b.classList.toggle('lit', i < n * 5));
    $$('.gift', sceneWrap).forEach((g, i) => { g.classList.toggle('show', i < n); g.style.setProperty('--gi', i); });
    $('#counter', sceneWrap).textContent = G().gameToys.length;
    const shelf = G().gameToys.slice(-12);
    for (let i = 0; i < 12; i++) {
      const slot = $('#slot-' + i, sceneWrap), v = shelf[i] || '';
      if (slot.textContent !== v) { slot.textContent = v; slot.classList.remove('new'); if (v) { void slot.getBoundingClientRect(); slot.classList.add('new'); } }
    }
    sceneWrap.classList.toggle('is-finale', G().finale);
  }

  function renderStatus(bump) {
    $('#score').textContent = G().points;
    if (bump) { const s = $('#score'); s.classList.remove('bump'); void s.offsetWidth; s.classList.add('bump'); }
    $('#toyCount').textContent = G().gameToys.length;
    const n = doneCount();
    $('#progressFill').style.width = `${(n / 5) * 100}%`;
    $('#progressLabel').textContent = `${n} din 5 ateliere`;
    $('#progressBar').setAttribute('aria-valuenow', n);
    $('#level').value = String(G().level);
    $('#heroSub').textContent = S.name
      ? `Bun venit în fabrică, ${S.name}! Nivel: ${LEVELS[G().level]}.`
      : 'Ajută spiridușii să pregătească darurile! Fiecare atelier pornește o parte a fabricii.';
  }

  function renderStations() {
    const box = $('#stations');
    box.innerHTML = '';
    WS.forEach(w => {
      const st = G().ws[w.k], sess = st.sess;
      const card = el('article', 'station' + (st.done ? ' done' : '') + (sess ? ' active' : ''));
      card.style.setProperty('--bg', w.bg);
      const stars = [0, 1, 2].map(i => `<span class="${i < st.stars ? '' : 'off'}">⭐</span>`).join('');
      const state = sess ? `În lucru: ${sess.idx + (sess.solved ? 1 : 0)} din ${SESSION_LEN}` : st.done ? 'Atelier pornit ✓' : 'Te așteaptă!';
      const label = sess ? 'Continuă ➜' : st.done ? 'Joacă din nou' : 'Intră în atelier';
      card.innerHTML = `${ART.elf(w.k, { cls: G().finale ? 'm-cheer' : '' })}
        <h3>${w.icon} ${w.name}</h3><p class="who">${w.elf}</p>
        <div class="st-stars" aria-label="${st.stars} din 3 steluțe">${stars}</div>
        <div class="st-state">${state}</div>
        <button class="btn ${st.done ? 'btn-ghost' : 'btn-green'}" type="button">${label}</button>`;
      if (G().finale) card.querySelector('.elf-svg').classList.remove('m-idle');
      card.querySelector('button').addEventListener('click', e => { e.stopPropagation(); openWorkshop(w.k); });
      card.addEventListener('click', () => openWorkshop(w.k));
      box.appendChild(card);
    });
  }

  function santaSays(text) {
    $('#santaTipText').textContent = text;
    const tip = $('#santaTip'); tip.classList.remove('pop'); void tip.offsetWidth; tip.classList.add('pop');
  }
  function santaDefault() {
    const n = doneCount(), name = S.name ? `, ${S.name}` : '';
    if (G().finale) return santaSays(`Fabrica merge din plin! Îți mulțumesc din suflet${name}! 🎄`);
    if (n === 0) return santaSays(`Ho-ho-ho${name}! Alege un atelier și ajută-i pe spiriduși să pornească fabrica!`);
    santaSays(`Bravo${name}! Mai ${n === 4 ? 'este un singur atelier' : `sunt ${5 - n} ateliere`} până pornește toată fabrica.`);
  }

  function renderAll() { renderScene(); renderStatus(); renderStations(); santaDefault(); }

  function sparkleAt(xPct, yPct, count = 14) {
    if (reducedMotion()) return;
    for (let i = 0; i < count; i++) {
      const s = el('span', 'sparkle', pick(['✨', '⭐', '❄️', '🌟']));
      s.style.left = xPct + '%'; s.style.top = yPct + '%';
      const a = Math.random() * Math.PI * 2, r = 40 + Math.random() * 90;
      s.style.setProperty('--dx', `${Math.cos(a) * r}px`); s.style.setProperty('--dy', `${Math.sin(a) * r}px`);
      sceneWrap.appendChild(s); setTimeout(() => s.remove(), 1100);
    }
  }
  function confetti(n = 80) {
    if (reducedMotion()) return;
    const host = document.querySelector('dialog[open]') || document.body;
    const colors = ['#c83d42', '#f4c95d', '#24765d', '#477da5', '#ffffff', '#8a55c7'];
    for (let i = 0; i < n; i++) {
      const c = el('i', 'confetti');
      c.style.left = Math.random() * 100 + 'vw'; c.style.background = colors[i % colors.length];
      c.style.setProperty('--t', 1.6 + Math.random() * 1.6 + 's'); c.style.setProperty('--dx', (Math.random() * 2 - 1) * 120 + 'px');
      c.style.setProperty('--r', (Math.random() * 2 - 1) * 1080 + 'deg'); c.style.animationDelay = Math.random() * 0.4 + 's';
      host.appendChild(c); setTimeout(() => c.remove(), 4000);
    }
  }

  /* ───────────────────────── 5. ATELIERUL ───────────────────────── */
  const dlgWs = $('#dlgWs');
  let cur = null; // { w, sess, task, api, done }

  function pickTask(k, sess) {
    const lvl = G().level, pool = BANK[k][lvl], key = `${k}-${lvl}`;
    let used = new Set(G().used[key] || []);
    let cand = pool.filter(t => !used.has(t.id));
    if (!cand.length) { G().used[key] = []; used = new Set(); cand = pool.filter(t => !sess.seen.includes(t.id)); if (!cand.length) cand = pool; }
    const best = Math.min(...cand.map(t => Math.abs(t.d - sess.diff)));
    // printre sarcinile cu dificultatea potrivită, preferă un tip de interacțiune diferit de cel anterior
    const near = cand.filter(t => Math.abs(t.d - sess.diff) === best);
    const lastType = sess.seen.length ? (taskById(sess.seen[sess.seen.length - 1]) || {}).t : null;
    const varied = near.filter(t => t.t !== lastType);
    const t = pick(varied.length ? varied : near);
    (G().used[key] = G().used[key] || []).push(t.id);
    sess.seen.push(t.id);
    return t.id;
  }

  function openWorkshop(k) {
    Sound.unlock();
    const w = WSK[k], st = G().ws[k];
    if (!st.sess) {
      st.sess = { idx: 0, diff: G().level === 0 ? 1 : 2, taskId: null, tries: 0, hinted: false, pts: 0, res: [], seen: [], toys: [], noHint: true, solved: false };
      st.sess.taskId = pickTask(k, st.sess);
    }
    const sess = st.sess;
    // sarcina a fost rezolvată chiar înainte de reîncărcarea paginii: trecem direct la următoarea
    if (sess.solved) {
      sess.solved = false; sess.idx++;
      if (sess.idx >= SESSION_LEN) { save(); finishWorkshop(k); return; }
      sess.taskId = pickTask(k, sess);
    }
    if (!sess.taskId || !taskById(sess.taskId)) sess.taskId = pickTask(k, sess);
    save();
    $('#ws').style.setProperty('--wsbg', w.bg);
    $('#wsTitle').textContent = `${w.icon} ${w.name}`;
    $('#wsElf').innerHTML = ART.elf(k);
    $('#elfName').textContent = w.elf;
    cur = { w, sess };
    showTask(true);
    if (!dlgWs.open) dlgWs.showModal();
    Sound.play('tap');
  }

  function setMood(m, ms) {
    const svg = $('#wsElf .elf-svg'); if (!svg) return;
    svg.classList.remove('m-idle', 'm-happy', 'm-think', 'm-sad', 'm-cheer', 'm-wave');
    void svg.getBoundingClientRect();
    svg.classList.add('m-' + m);
    clearTimeout(setMood.t);
    if (ms) setMood.t = setTimeout(() => setMood('idle'), ms);
  }
  function elfSay(text) { const b = $('#elfSay'); b.textContent = text; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }

  function renderDots() {
    const d = $('#wsDots'); d.innerHTML = '';
    for (let i = 0; i < SESSION_LEN; i++) {
      const r = cur.sess.res[i];
      d.appendChild(el('i', i === cur.sess.idx && !cur.done ? 'cur' : r ? (r === 'ok' ? 'ok' : 'help') : ''));
    }
    d.setAttribute('aria-label', `Sarcina ${Math.min(cur.sess.idx + 1, SESSION_LEN)} din ${SESSION_LEN}`);
    $('#wsScore').textContent = cur.sess.pts;
  }

  function showTask(first) {
    const sess = cur.sess, task = taskById(sess.taskId);
    cur.task = task; cur.done = false;
    $('#taskType').textContent = TYPE_LABEL[task.t];
    $('#taskDiff').textContent = DIFF_LABEL[task.d];
    $('#taskQ').textContent = task.q;
    $('#hintBox').hidden = true; $('#hintBox').innerHTML = `<b>💡 Indiciu:</b> ${esc(task.h)}`;
    $('#feedback').className = 'feedback'; $('#feedback').innerHTML = '';
    $('#btnHint').hidden = ['open', 'build'].includes(task.t) && !task.h;
    $('#btnCheck').hidden = false; $('#btnNext').hidden = true;
    $('#btnCheck').textContent = ['open', 'build'].includes(task.t) ? '✔ Gata, am creat!' : '✔ Verifică';
    $('#btnSpeak').hidden = !Voice.available();
    const area = $('#taskArea'); area.innerHTML = '';
    cur.api = TYPES[task.t](task, area);
    // dacă elevul a greșit deja înainte de reîncărcarea paginii, păstrăm ajutorul primit
    if (sess.tries >= 1) $('#hintBox').hidden = false;
    if (sess.tries >= 2) cur.api.simplify?.();
    renderDots();
    setMood(first && sess.idx === 0 ? 'wave' : 'idle', 1800);
    elfSay(first && sess.idx === 0 ? `${pick(cur.w.greet)} ${S.name ? S.name + ', a' : 'A'}vem ${SESSION_LEN} provocări de rezolvat.` : first ? 'Ne-am întors! Hai să continuăm de unde am rămas.' : pick(['Hai la următoarea!', 'Gata pentru încă una?', 'Uite ce urmează!']));
    $('#taskCard').scrollTop = 0;
    setTimeout(() => ($('.opt, .dd-item, input, .idea, .order-item .mv', area) || $('#btnCheck')).focus({ preventScroll: true }), 60);
  }

  function onCheck() {
    if (!cur || cur.done) return;
    Voice.stop();
    const r = cur.api.check();
    if (r.state === 'incomplete') { const f = $('#feedback'); f.className = 'feedback bad'; f.textContent = r.msg; Sound.play('tap'); return; }
    if (r.state === 'ok') success(); else mistake();
  }

  function success() {
    const { sess, task, w } = cur;
    cur.done = true;
    const creative = ['open', 'build'].includes(task.t);
    let p = creative ? 10 : sess.tries === 0 ? 10 + (task.d === 3 ? 5 : 0) : sess.tries === 1 ? 7 : 5;
    const firstTry = sess.tries === 0;
    sess.pts += p; G().points += p;
    sess.res[sess.idx] = firstTry ? 'ok' : 'help';
    if (sess.tries > 0 || sess.hinted) sess.noHint = false;
    const newBadges = [];
    if (firstTry && !creative) { G().streak++; if (G().streak >= 5) newBadges.push(award('streak5')); } else if (!creative) G().streak = 0;
    if (task.d === 3 && !creative) { S.hardSolved++; if (S.hardSolved >= 3) newBadges.push(award('hard3')); }
    if (sess.tries >= 2) newBadges.push(award('brave'));
    const toy = earnToy(sess);
    if (Object.keys(S.toys).length >= 12) newBadges.push(award('collector'));

    // adaptare: răspuns perfect → sarcină mai grea; după ajutor → mai ușoară
    let adapt = '';
    if (!creative) {
      if (firstTry && sess.diff < 3) { sess.diff++; adapt = pick(SAY.harder); }
      else if (sess.tries >= 2 && sess.diff > 1) { sess.diff--; adapt = pick(SAY.easier); }
    }
    sess.tries = 0; sess.hinted = false;
    const f = $('#feedback'); f.className = 'feedback ok';
    const expl = task.x ? `<small>${esc(task.x)}</small>` : '';
    f.innerHTML = creative ? `${pick(SAY.creative)} +${p} ⭐ și o jucărie nouă: ${toy}` : `${pick(['Corect!', 'Bravo!', 'Excelent!', 'Super!'])} +${p} ⭐ și o jucărie nouă: ${toy}${expl}`;
    const got = newBadges.filter(Boolean);
    if (got.length) f.innerHTML += `<small>🏅 Insignă nouă: ${got.map(b => `${b.icon} ${b.name}`).join(', ')}</small>`;
    setMood('happy', 2200);
    elfSay(adapt || pick(w.right));
    Sound.play('right'); setTimeout(() => Sound.play('toy'), 350);
    confetti(task.d === 3 ? 60 : 30);
    finishStep();
  }

  function mistake() {
    const { sess, task } = cur;
    sess.tries++;
    G().streak = 0;
    Sound.play('wrong');
    const f = $('#feedback'); f.className = 'feedback bad';
    if (sess.tries === 1) {
      $('#hintBox').hidden = false; sess.hinted = true; sess.noHint = false;
      f.textContent = pick(SAY.wrong);
      setMood('sad', 2600); elfSay(`${pick(SAY.hint)} ${task.h}`);
    } else if (sess.tries === 2) {
      cur.api.simplify?.();
      f.textContent = pick(SAY.simple);
      setMood('think', 2600); elfSay(pick(SAY.simple));
    } else {
      cur.api.reveal?.();
      cur.done = true;
      const p = 2; sess.pts += p; G().points += p;
      sess.res[sess.idx] = 'help';
      if (sess.diff > 1) sess.diff--;
      sess.tries = 0; sess.hinted = false;
      f.innerHTML = `Răspunsul corect este acum pe ecran. +${p} ⭐ pentru curaj!${task.x ? `<small>${esc(task.x)}</small>` : ''}`;
      setMood('sad', 2000); elfSay(pick(SAY.reveal));
      finishStep();
      return;
    }
    save();
  }

  function finishStep() {
    cur.sess.solved = true;
    $('#btnCheck').hidden = true; $('#btnHint').hidden = true; $('#btnNext').hidden = false;
    $('#btnNext').textContent = cur.sess.idx + 1 >= SESSION_LEN ? 'Termină atelierul 🎉' : 'Continuă ➜';
    renderDots(); renderStatus(true); renderScene(); save();
    $('#btnNext').focus({ preventScroll: true });
  }

  function onNext() {
    const { sess, w } = cur;
    sess.solved = false;
    sess.idx++;
    if (sess.idx >= SESSION_LEN) { finishWorkshop(w.k); return; }
    sess.taskId = pickTask(w.k, sess);
    save();
    showTask(false);
  }

  function onHint() {
    if (!cur || cur.done) return;
    $('#hintBox').hidden = false; cur.sess.hinted = true; cur.sess.noHint = false;
    setMood('think', 2000); elfSay(`${pick(SAY.hint)} ${cur.task.h}`);
    Sound.play('hint'); save();
  }

  function closeWorkshop() {
    Voice.stop();
    if (dlgWs.open) dlgWs.close();
    cur = null;
    renderAll();
  }

  /* ───────────────────────── 6. TIPURILE DE SARCINI ───────────────────────── */
  const TYPES = {};

  // ── alegere (și „găsește intrusul”)
  TYPES.choice = (task, area) => {
    const box = el('div', 'opts' + (task.v ? ' visual' : ''));
    box.setAttribute('role', 'group');
    let sel = null;
    shuffle(task.o.map((text, i) => ({ text, ok: i === 0 }))).forEach(o => {
      const b = el('button', 'opt', esc(o.text)); b.type = 'button'; b.dataset.ok = o.ok ? '1' : '';
      b.addEventListener('click', () => { if (b.disabled || cur.done) return; $$('.opt', box).forEach(x => x.classList.remove('sel')); b.classList.add('sel'); sel = b; Sound.play('tap'); });
      box.appendChild(b);
    });
    area.appendChild(box);
    const all = () => $$('.opt', box);
    return {
      check() {
        if (!sel) return { state: 'incomplete', msg: 'Alege mai întâi un răspuns.' };
        if (sel.dataset.ok) { sel.classList.add('ok'); all().forEach(b => { b.disabled = true; }); return { state: 'ok' }; }
        sel.classList.remove('sel'); sel.classList.add('bad'); sel.disabled = true; sel = null;
        return { state: 'wrong' };
      },
      simplify() { const w = all().filter(b => !b.dataset.ok && !b.disabled); if (w.length) { w[0].disabled = true; w[0].classList.add('off'); } },
      reveal() { all().forEach(b => { b.disabled = true; if (b.dataset.ok) b.classList.add('ok'); }); }
    };
  };
  TYPES.odd = TYPES.choice;

  // ── răspuns scris
  TYPES.text = (task, area) => {
    const wrap = el('div', 'text-answer');
    const inp = el('input'); inp.type = 'text'; inp.autocomplete = 'off'; inp.setAttribute('aria-label', 'Răspunsul tău');
    inp.inputMode = /^\d+$/.test(task.a[0]) ? 'numeric' : 'text';
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); onCheck(); } });
    wrap.appendChild(inp); area.appendChild(wrap);
    let choice = null;
    const okText = v => task.a.some(a => norm(a) === norm(v));
    return {
      check() {
        if (choice) return choice.check();
        if (!inp.value.trim()) return { state: 'incomplete', msg: 'Scrie mai întâi răspunsul.' };
        if (okText(inp.value)) { inp.classList.add('ok'); inp.disabled = true; inp.value = task.a.find(a => norm(a) === norm(inp.value)); return { state: 'ok' }; }
        inp.classList.remove('bad'); void inp.offsetWidth; inp.classList.add('bad'); inp.select();
        return { state: 'wrong' };
      },
      simplify() {
        // varianta simplificată: alegi dintre câteva răspunsuri
        let o = task.alt;
        if (!o) {
          const n = +task.a[0];
          const ds = shuffle([n + 1, n - 1, n + 10, n - 10, n + 2].filter(x => x >= 0 && x !== n)).slice(0, 2);
          o = [String(n), ...ds.map(String)];
        }
        wrap.innerHTML = '<p class="open-help">Alege răspunsul potrivit:</p>';
        choice = TYPES.choice({ o, v: false }, wrap);
      },
      reveal() { if (choice) choice.reveal(); else { inp.value = task.a[0]; inp.classList.add('ok'); inp.disabled = true; } }
    };
  };

  // ── ordonare (trage în listă sau folosește săgețile)
  TYPES.order = (task, area) => {
    const n = task.items.length;
    let order = shuffle(task.items.map((_, i) => i));
    while (n > 1 && order.every((v, i) => v === i)) order = shuffle(order);
    let locked = 0;
    const list = el('ol', 'order-list');
    area.appendChild(list);
    area.appendChild(el('p', 'open-help', 'Trage rândurile sau folosește săgețile ⬆️ ⬇️.'));
    function draw() {
      list.innerHTML = '';
      order.forEach((v, pos) => {
        const li = el('li', 'order-item' + (pos < locked ? ' locked' : ''));
        li.dataset.v = v;
        li.innerHTML = `<span class="num">${pos + 1}</span><span class="txt">${esc(task.items[v])}</span>
          <button type="button" class="mv" aria-label="Mută mai sus" ${pos <= locked ? 'disabled' : ''}>⬆️</button>
          <button type="button" class="mv" aria-label="Mută mai jos" ${pos < locked || pos === n - 1 ? 'disabled' : ''}>⬇️</button>`;
        const [up, down] = $$('.mv', li);
        up.addEventListener('click', () => move(pos, pos - 1, true));
        down.addEventListener('click', () => move(pos, pos + 1, true));
        li.addEventListener('pointerdown', e => startDrag(e, li));
        list.appendChild(li);
      });
    }
    function move(a, b, focus) {
      if (cur.done || b < locked || a < locked || b >= n) return;
      const [x] = order.splice(a, 1); order.splice(b, 0, x);
      Sound.play('tap'); draw();
      if (focus) { const btn = $$('.order-item', list)[b]?.querySelector(b < a ? '.mv' : '.mv:last-child'); (btn && !btn.disabled ? btn : $$('.order-item', list)[b]?.querySelector('.mv:not(:disabled)'))?.focus(); }
    }
    function startDrag(e, li) {
      if (e.target.closest('.mv') || cur.done || li.classList.contains('locked')) return;
      li.setPointerCapture(e.pointerId); li.classList.add('dragging');
      const onMove = ev => {
        const over = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('.order-item');
        if (!over || over === li || !list.contains(over) || over.classList.contains('locked')) return;
        // de îndată ce degetul ajunge peste alt rând, rândul tras îi ia locul
        const items = $$('.order-item', list), from = items.indexOf(li), to = items.indexOf(over);
        const [x] = order.splice(from, 1); order.splice(to, 0, x);
        list.insertBefore(li, to > from ? over.nextSibling : over);
      };
      const onUp = () => { li.removeEventListener('pointermove', onMove); li.removeEventListener('pointerup', onUp); li.removeEventListener('pointercancel', onUp); li.classList.remove('dragging'); Sound.play('drop'); draw(); };
      li.addEventListener('pointermove', onMove); li.addEventListener('pointerup', onUp); li.addEventListener('pointercancel', onUp);
    }
    draw();
    return {
      check() {
        const ok = order.every((v, i) => v === i);
        const items = $$('.order-item', list);
        if (ok) { items.forEach(li => li.classList.add('ok')); locked = n; $$('.mv', list).forEach(b => { b.disabled = true; }); return { state: 'ok' }; }
        items.forEach((li, i) => { if (+li.dataset.v !== i) li.classList.add('bad'); });
        setTimeout(() => $$('.order-item.bad', list).forEach(li => li.classList.remove('bad')), 1400);
        return { state: 'wrong' };
      },
      simplify() { // fixăm la locul lui primul element încă neașezat
        const want = locked; const at = order.indexOf(want);
        order.splice(at, 1); order.splice(locked, 0, want); locked++;
        if (locked < n && order[locked] === locked) locked++;
        draw();
      },
      reveal() { order = task.items.map((_, i) => i); locked = n; draw(); $$('.order-item', list).forEach(li => li.classList.add('ok')); }
    };
  };

  /** Fabrică pentru sarcinile cu locuri de completat (asociere, sortare, completare, puzzle).
   *  slots: [{ el, key }]; tiles: elementele .dd-item cu data-key; pool: zona de pornire. */
  function slotGame(area, { slots, tiles, pool, single = true, onPlaced }) {
    DnD(area, (item, target) => {
      if (cur.done || item.classList.contains('locked')) return;
      if (target === pool) { pool.appendChild(item); Sound.play('drop'); return; }
      const slot = slots.find(s => s.el === target);
      if (!slot || slot.el.classList.contains('ok-slot')) return;
      const box = slot.el.querySelector('.bin-items') || slot.el;
      if (single) {
        const old = box.querySelector('.dd-item');
        if (old && old !== item) { const from = item.parentElement; (from && from !== pool && slots.some(s => (s.el.querySelector('.bin-items') || s.el) === from) ? from : pool).appendChild(old); }
      }
      box.appendChild(item); Sound.play('drop'); onPlaced?.();
    });
    const placedIn = s => $$('.dd-item', s.el);
    const lockTile = (tile, s) => { (s.el.querySelector('.bin-items') || s.el).appendChild(tile); tile.classList.add('ok', 'locked'); tile.setAttribute('aria-disabled', 'true'); if (single) s.el.classList.add('ok-slot'); };
    function placeCorrect(n) { // așază corect n piese (pentru varianta simplificată)
      let left = n;
      for (const s of slots) {
        if (!left) break;
        const need = single ? (s.el.classList.contains('ok-slot') ? [] : [s.key]) : (s.keys || []).filter(k => !placedIn(s).some(t => t.dataset.key === k && t.classList.contains('locked')));
        for (const key of need) {
          if (!left) break;
          if (single) { const old = placedIn(s)[0]; if (old && old.dataset.key !== key) pool.appendChild(old); }
          const tile = tiles.find(t => t.dataset.key === key && !t.classList.contains('locked') && (!single || t.parentElement !== s.el)) || tiles.find(t => t.dataset.key === key && !t.classList.contains('locked'));
          if (tile) { lockTile(tile, s); left--; }
        }
      }
    }
    return {
      check() {
        if (tiles.some(t => !slots.some(s => s.el.contains(t))) && (single ? slots.some(s => !placedIn(s).length) : true)) {
          return { state: 'incomplete', msg: single ? 'Mai sunt locuri goale. Pune câte o piesă în fiecare.' : 'Mai ai piese de așezat.' };
        }
        let wrong = 0;
        for (const s of slots) for (const t of placedIn(s)) {
          if (t.classList.contains('locked')) continue;
          const good = single ? t.dataset.key === s.key : s.keys.includes(t.dataset.key);
          if (good) lockTile(t, s); else { wrong++; t.classList.add('bad'); }
        }
        if (!wrong) return { state: 'ok' };
        setTimeout(() => $$('.dd-item.bad', area).forEach(t => { t.classList.remove('bad'); pool.appendChild(t); }), 1000);
        return { state: 'wrong' };
      },
      placeCorrect,
      revealAll() { placeCorrect(999); }
    };
  }
  const tile = (key, html, cls = '') => { const t = el('button', 'dd-item ' + cls, html); t.type = 'button'; t.dataset.key = key; return t; };

  // ── asociere (imagine – cuvânt, umbră – jucărie, calcul – rezultat)
  TYPES.match = (task, area) => {
    const grid = el('div', 'match'), pool = el('div', 'pool dd-target');
    pool.setAttribute('tabindex', '0'); pool.setAttribute('aria-label', 'Piesele de așezat');
    const slots = task.pairs.map(([left], i) => {
      const row = el('div', 'm-row');
      const l = el('div', 'm-left' + (task.shadow ? ' shadow' : isEmoji(left) ? ' big' : ''), esc(left));
      if (task.shadow) l.setAttribute('aria-label', 'umbra unei jucării');
      const s = el('div', 'slot dd-target'); s.setAttribute('tabindex', '0'); s.setAttribute('role', 'button'); s.setAttribute('aria-label', `Locul pentru ${task.shadow ? 'umbra ' + (i + 1) : left}`);
      row.append(l, s); grid.appendChild(row);
      return { el: s, key: String(i) };
    });
    const tiles = shuffle(task.pairs.map(([, right], i) => tile(String(i), esc(right))));
    tiles.forEach(t => pool.appendChild(t));
    area.append(grid, pool);
    const g = slotGame(area, { slots, tiles, pool });
    return { check: g.check, simplify: () => g.placeCorrect(1), reveal: g.revealAll };
  };

  // ── sortare în cutii
  TYPES.sort = (task, area) => {
    const bins = el('div', 'bins'), pool = el('div', 'pool dd-target');
    pool.setAttribute('tabindex', '0'); pool.setAttribute('aria-label', 'Piesele de sortat');
    const slots = task.bins.map((b, bi) => {
      const box = el('div', 'bin dd-target', `<h4>${esc(b.label)}</h4><div class="bin-items"></div>`);
      box.setAttribute('tabindex', '0'); box.setAttribute('role', 'button'); box.setAttribute('aria-label', `Cutia: ${b.label}`);
      bins.appendChild(box);
      return { el: box, keys: b.items.map((_, ii) => `${bi}-${ii}`) };
    });
    const tiles = shuffle(task.bins.flatMap((b, bi) => b.items.map((it, ii) => tile(`${bi}-${ii}`, esc(it)))));
    tiles.forEach(t => pool.appendChild(t));
    area.append(bins, pool);
    const g = slotGame(area, { slots, tiles, pool, single: false });
    return { check: g.check, simplify: () => g.placeCorrect(2), reveal: g.revealAll };
  };

  // ── completarea literelor lipsă
  TYPES.fill = (task, area) => {
    const word = el('div', 'word'), pool = el('div', 'pool dd-target');
    pool.setAttribute('tabindex', '0'); pool.setAttribute('aria-label', 'Literele');
    const letters = [...task.word], slots = [];
    letters.forEach((ch, i) => {
      if (task.blanks.includes(i)) {
        const s = el('div', 'slot dd-target'); s.setAttribute('tabindex', '0'); s.setAttribute('role', 'button'); s.setAttribute('aria-label', `Litera ${i + 1}, lipsă`);
        word.appendChild(s); slots.push({ el: s, key: ch });
      } else word.appendChild(el('div', 'ch', esc(ch)));
    });
    const tiles = shuffle(task.tiles).map(ch => tile(ch, esc(ch)));
    tiles.forEach(t => pool.appendChild(t));
    area.append(word, pool);
    const g = slotGame(area, { slots, tiles, pool });
    return {
      check: g.check,
      simplify() {
        if (slots.length > 1) return g.placeCorrect(1);
        // o singură literă lipsă: lăsăm doar două variante
        const extra = tiles.filter(t => !slots.some(s => s.key === t.dataset.key) && pool.contains(t));
        extra.slice(0, Math.max(0, extra.length - 1)).forEach(t => t.remove());
      },
      reveal: g.revealAll
    };
  };

  // ── construirea unui model (piesele din paletă se pot folosi de câte ori vrei)
  TYPES.pattern = (task, area) => {
    const row = el('div', 'pattern'), palette = el('div', 'palette');
    const slots = [];
    let ai = 0;
    task.seq.forEach(v => {
      if (v === '?') {
        const s = el('div', 'slot dd-target'); s.setAttribute('tabindex', '0'); s.setAttribute('role', 'button'); s.setAttribute('aria-label', 'Loc gol în model');
        s.dataset.key = task.answer[ai++]; row.appendChild(s); slots.push(s);
      } else row.appendChild(el('div', 'cell', esc(v)));
    });
    task.palette.forEach(v => { const t = tile(v, esc(v), 'clone'); t.setAttribute('aria-label', `Piesa ${v}`); palette.appendChild(t); });
    area.append(row, el('p', 'open-help', 'Atinge o piesă de jos ca să umpli primul loc gol, sau trage piesa unde vrei. Atinge un loc umplut ca să-l golești.'), palette);
    const put = (s, v) => { s.innerHTML = ''; const t = el('span', 'dd-item placed', esc(v)); t.dataset.key = v; s.appendChild(t); Sound.play('drop'); };
    DnD(area, (item, target) => {
      if (cur.done) return;
      if (item.classList.contains('clone') && slots.includes(target) && !target.classList.contains('ok-slot')) put(target, item.dataset.key);
    }, item => {
      if (cur.done) return true;
      // o piesă deja pusă: o atingi și locul se golește
      if (!item.classList.contains('clone')) { const s = item.closest('.slot'); if (s && !s.classList.contains('ok-slot')) { s.innerHTML = ''; Sound.play('tap'); } return true; }
      const s = slots.find(x => !x.firstChild); if (s) { put(s, item.dataset.key); return true; }
      return false;
    });
    const lock = s => { s.classList.add('ok-slot'); s.firstChild?.classList.add('ok', 'locked'); };
    return {
      check() {
        if (slots.some(s => !s.firstChild)) return { state: 'incomplete', msg: 'Mai sunt locuri goale în model.' };
        let wrong = 0;
        slots.forEach(s => { if (s.classList.contains('ok-slot')) return; if (s.firstChild.dataset.key === s.dataset.key) lock(s); else { wrong++; s.firstChild.classList.add('bad'); } });
        if (!wrong) return { state: 'ok' };
        setTimeout(() => slots.forEach(s => { if (s.firstChild?.classList.contains('bad')) s.innerHTML = ''; }), 1000);
        return { state: 'wrong' };
      },
      simplify() { const s = slots.find(x => !x.classList.contains('ok-slot')); if (s) { put(s, s.dataset.key); lock(s); } },
      reveal() { slots.forEach(s => { if (!s.classList.contains('ok-slot')) { put(s, s.dataset.key); lock(s); } }); }
    };
  };

  // ── puzzle cu imagini
  const picUrl = key => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300">${ART.pictures[key].svg}</svg>`)}`;
  TYPES.puzzle = (task, area) => {
    const n = task.n, url = picUrl(task.pic);
    const wrap = el('div', 'puzzle'), grid = el('div', 'pz-grid'), pool = el('div', 'pz-tray pool dd-target');
    grid.style.gridTemplateColumns = `repeat(${n},1fr)`; grid.style.setProperty('--guide', `url("${url}")`);
    pool.setAttribute('tabindex', '0'); pool.setAttribute('aria-label', 'Piesele puzzle-ului');
    const ps = n === 2 ? 'min(120px,30vw)' : 'min(88px,22vw)';
    const slots = [];
    for (let i = 0; i < n * n; i++) {
      const s = el('div', 'slot dd-target'); s.setAttribute('tabindex', '0'); s.setAttribute('role', 'button'); s.setAttribute('aria-label', `Locul ${i + 1}`);
      grid.appendChild(s); slots.push({ el: s, key: String(i) });
    }
    const tiles = shuffle(Array.from({ length: n * n }, (_, i) => {
      const r = Math.floor(i / n), c = i % n;
      const t = tile(String(i), '', 'piece');
      t.setAttribute('aria-label', `Piesa ${i + 1}`);
      Object.assign(t.style, { backgroundImage: `url("${url}")`, backgroundSize: `${n * 100}% ${n * 100}%`, backgroundPosition: `${(c / (n - 1)) * 100}% ${(r / (n - 1)) * 100}%` });
      t.style.setProperty('--ps', ps);
      return t;
    }));
    tiles.forEach(t => pool.appendChild(t));
    wrap.append(grid, pool); area.appendChild(wrap);
    area.appendChild(el('p', 'open-help', `Reface ${ART.pictures[task.pic].name}: trage fiecare piesă la locul ei.`));
    const g = slotGame(area, { slots, tiles, pool });
    return { check: g.check, simplify() { grid.classList.add('guided'); g.placeCorrect(n === 2 ? 1 : 3); }, reveal: g.revealAll };
  };

  // ── construcție liberă (creativ)
  TYPES.build = (task, area) => {
    const wrap = el('div', 'build'), canvas = el('div', 'canvas dd-target', ART.bases[task.base]), palette = el('div', 'palette');
    canvas.setAttribute('tabindex', '0'); canvas.setAttribute('role', 'button'); canvas.setAttribute('aria-label', 'Zona de construcție');
    task.palette.forEach(v => { const t = tile(v, esc(v), 'clone'); t.setAttribute('aria-label', `Piesa ${v}`); palette.appendChild(t); });
    const count = el('p', 'build-count');
    wrap.append(canvas, palette); area.append(wrap, count);
    const upd = () => { const c = $$('.placed', canvas).length; count.textContent = c >= task.min ? `Minunat! Ai pus ${c} piese. Poți adăuga oricâte vrei.` : `Ai pus ${c} din cel puțin ${task.min} piese. Atinge o piesă, apoi locul unde o vrei. Atinge o piesă pusă ca s-o scoți.`; };
    function place(v, pt) {
      const r = canvas.getBoundingClientRect();
      let x = pt ? ((pt.x - r.left) / r.width) * 100 : 30 + Math.random() * 40, y = pt ? ((pt.y - r.top) / r.height) * 100 : 30 + Math.random() * 40;
      x = Math.min(95, Math.max(5, x)); y = Math.min(95, Math.max(5, y));
      const p = el('button', 'placed', esc(v)); p.type = 'button'; p.setAttribute('aria-label', `${v} – apasă ca să scoți piesa`);
      p.style.left = x + '%'; p.style.top = y + '%';
      p.addEventListener('click', e => { e.stopPropagation(); if (cur.done) return; p.remove(); upd(); Sound.play('tap'); });
      canvas.appendChild(p); Sound.play('drop'); upd();
    }
    DnD(area, (item, target, pt) => { if (!cur.done && target === canvas && item.classList.contains('clone')) place(item.dataset.key, pt); }, null, { keepSelection: true });
    upd();
    return {
      check() { const c = $$('.placed', canvas).length; return c >= task.min ? { state: 'ok' } : { state: 'incomplete', msg: `Mai adaugă ${task.min - c} ${task.min - c === 1 ? 'piesă' : 'piese'}.` }; }
    };
  };

  // ── provocare creativă cu răspuns deschis
  TYPES.open = (task, area) => {
    area.appendChild(el('p', 'open-help', 'Spune-ți ideea cu voce tare, scrie-o sau alege una dintre idei ca să te inspiri.'));
    const ideas = el('div', 'ideas');
    let chosen = '';
    task.a.forEach(a => {
      const b = el('button', 'idea', esc(a)); b.type = 'button';
      b.addEventListener('click', () => { if (cur.done) return; $$('.idea', ideas).forEach(x => x.classList.remove('sel')); b.classList.add('sel'); chosen = a; Sound.play('tap'); });
      ideas.appendChild(b);
    });
    const note = el('textarea', 'open-note'); note.placeholder = 'Ideea mea (nu e obligatoriu să scrii)…'; note.setAttribute('aria-label', 'Ideea mea');
    area.append(ideas, note);
    return { check() { note.disabled = true; $$('.idea', ideas).forEach(b => { b.disabled = true; }); void chosen; return { state: 'ok' }; } };
  };

  /* ───────────────────────── 7. TRAGE ȘI PLASEAZĂ ─────────────────────────
     Funcționează cu mouse, deget sau creion (Pointer Events) și, pentru accesibilitate,
     prin atingere/Enter: alegi piesa, apoi alegi locul. */
  function DnD(root, onDrop, onTap, opts = {}) {
    let drag = null, sel = null, suppress = false;
    const host = () => root.closest('dialog') || document.body;
    const targetAt = (x, y) => { const t = document.elementFromPoint(x, y)?.closest('.dd-target'); return t && root.contains(t) ? t : null; };
    const clearSel = () => { if (sel) sel.classList.remove('sel'); sel = null; };
    root.addEventListener('pointerdown', e => {
      const it = e.target.closest('.dd-item');
      if (!it || !root.contains(it) || it.classList.contains('locked') || it.classList.contains('placed') || e.button > 0 || cur?.done) return;
      drag = { it, x: e.clientX, y: e.clientY, ghost: null, over: null };
      try { it.setPointerCapture(e.pointerId); } catch { /* ignoră */ }
    });
    root.addEventListener('pointermove', e => {
      if (!drag) return;
      if (!drag.ghost) {
        if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) return;
        const r = drag.it.getBoundingClientRect();
        drag.ghost = drag.it.cloneNode(true); drag.ghost.classList.add('dd-ghost'); drag.ghost.classList.remove('sel');
        drag.ghost.style.width = r.width + 'px'; drag.ghost.style.height = r.height + 'px';
        host().appendChild(drag.ghost);
        if (!drag.it.classList.contains('clone')) drag.it.classList.add('dragging');
        clearSel();
      }
      drag.ghost.style.left = e.clientX + 'px'; drag.ghost.style.top = e.clientY + 'px';
      const t = targetAt(e.clientX, e.clientY);
      if (t !== drag.over) { drag.over?.classList.remove('over'); t?.classList.add('over'); drag.over = t; }
    });
    const end = e => {
      if (!drag) return;
      const d = drag; drag = null;
      if (d.ghost) {
        d.ghost.remove(); d.it.classList.remove('dragging'); d.over?.classList.remove('over');
        suppress = true; setTimeout(() => { suppress = false; }, 50);
        const t = e.type === 'pointerup' ? targetAt(e.clientX, e.clientY) : null;
        if (t) onDrop(d.it, t, { x: e.clientX, y: e.clientY });
      }
    };
    root.addEventListener('pointerup', end); root.addEventListener('pointercancel', end);
    root.addEventListener('click', e => {
      if (suppress || cur?.done) return;
      const it = e.target.closest('.dd-item'), t = e.target.closest('.dd-target');
      const usable = it && root.contains(it) && !it.classList.contains('locked');
      // cu o piesă aleasă, atingerea unui loc o pune acolo; atingerea altei piese din rezervă schimbă alegerea
      if (sel && t && root.contains(t) && it !== sel && !(usable && t.classList.contains('pool'))) {
        onDrop(sel, t, e.clientX || e.clientY ? { x: e.clientX, y: e.clientY } : null);
        if (!opts.keepSelection) clearSel();
        return;
      }
      if (usable) {
        if (onTap && onTap(it)) { clearSel(); return; }
        if (sel === it) clearSel(); else { clearSel(); sel = it; it.classList.add('sel'); Sound.play('tap'); }
      }
    });
    root.addEventListener('keydown', e => {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('dd-target') && root.contains(e.target)) {
        e.preventDefault(); if (sel) { onDrop(sel, e.target, null); if (!opts.keepSelection) clearSel(); }
      }
    });
  }

  /* ───────────────────────── 8. RECOMPENSE ───────────────────────── */
  function earnToy(sess) {
    const missing = TOYS.filter(t => !S.toys[t]);
    const toy = missing.length && Math.random() < 0.7 ? pick(missing) : pick(TOYS);
    S.toys[toy] = (S.toys[toy] || 0) + 1;
    G().gameToys.push(toy); sess.toys.push(toy);
    return toy;
  }
  function award(id) {
    if (S.badges[id]) return null;
    S.badges[id] = new Date().toISOString();
    return BADGES.find(b => b.id === id);
  }

  function finishWorkshop(k) {
    const w = WSK[k], st = G().ws[k], sess = st.sess;
    const stars = sess.pts >= 45 ? 3 : sess.pts >= 30 ? 2 : 1;
    const firstTime = !st.done;
    st.stars = Math.max(st.stars, stars); st.done = true; st.sess = null;
    const got = [award(k)];
    if (sess.noHint) got.push(award('nohint'));
    if (WS.every(x => G().ws[x.k].stars === 3)) got.push(award('stars'));
    if (WS.every(x => G().ws[x.k].done)) got.push(award('factory'));
    save();
    if (dlgWs.open) dlgWs.close();
    cur = null;
    $('#doneElf').innerHTML = ART.elf(k, { cls: 'm-cheer' });
    $('#doneElf .elf-svg').classList.remove('m-idle');
    $('#doneTitle').textContent = `${w.name} – gata!`;
    $('#doneStars').innerHTML = [0, 1, 2].map(i => `<span class="${i < stars ? '' : 'off'}">⭐</span>`).join('');
    $('#doneText').innerHTML = `Ai strâns <b>${pts(sess.pts)}</b> în acest atelier${S.name ? `, ${esc(S.name)}` : ''}! ${firstTime ? `Acum pornește <b>${w.part}</b>.` : 'Fabrica ta strălucește și mai tare!'}`;
    $('#doneToys').innerHTML = sess.toys.map((t, i) => `<span style="animation-delay:${i * 0.12}s">${t}</span>`).join('');
    $('#doneBadges').innerHTML = got.filter(Boolean).map(b => `<span class="badge"><i>${b.icon}</i>${b.name}</span>`).join('');
    $('#btnDoneOk').textContent = firstTime ? `Pornește: ${w.part}! ⚙️` : 'Înapoi în fabrică 🏭';
    $('#dlgDone').dataset.k = k; $('#dlgDone').dataset.first = firstTime ? '1' : '';
    $('#dlgDone').showModal();
    Sound.play('done'); confetti(110);
  }

  function afterDone() {
    const d = $('#dlgDone'), k = d.dataset.k, w = WSK[k];
    if (d.open) d.close();
    renderAll();
    if (d.dataset.first) {
      const comp = $('#' + w.comp, sceneWrap);
      comp.classList.remove('flash'); void comp.getBoundingClientRect(); comp.classList.add('flash');
      sparkleAt(w.pos[0], w.pos[1], 18);
      Sound.play('machine');
      santaSays(`${w.part} a pornit! ${doneCount() < 5 ? `Mai ${doneCount() === 4 ? 'este un atelier' : `sunt ${5 - doneCount()} ateliere`}.` : ''}`);
      $('#factory').scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
    }
    if (doneCount() === 5 && !G().finale) setTimeout(startFinale, reducedMotion() ? 200 : 1600);
  }

  /* ───────────────────────── 9. FINAL, VITRINA, JOC NOU ───────────────────────── */
  function startFinale() {
    G().finale = true; S.gamesDone++;
    award('factory');
    save(); renderAll();
    WS.forEach(w => sparkleAt(w.pos[0], w.pos[1], 10));
    Sound.play('finale');
    const name = S.name ? `, ${esc(S.name)}` : '';
    $('#finaleText').innerHTML = `Ho-ho-ho! Mulțumesc din suflet${name}! Datorită ție, toate cele cinci ateliere funcționează: luminițele strălucesc, banda transportoare duce darurile, iar spiridușii sărbătoresc. În această noapte, fiecare copil va primi un dar făcut cu drag. <b>Ai fost cel mai bun ajutor al meu!</b>`;
    const stars = WS.reduce((s, w) => s + G().ws[w.k].stars, 0);
    $('#finaleStats').innerHTML = `<span>⭐ ${pts(G().points)}</span><span>🌟 ${stars} din 15 steluțe</span><span>🧸 ${G().gameToys.length} jucării făcute</span><span>🏅 ${Object.keys(S.badges).length} insigne</span>`;
    setTimeout(() => { $('#dlgFinale').showModal(); confetti(160); }, 900);
  }

  function openShowcase() {
    $('#showcaseSub').textContent = `${S.name ? S.name + ' · ' : ''}${LEVELS[G().level]} · ${pts(G().points)} în acest joc · ${S.gamesDone} ${S.gamesDone === 1 ? 'fabrică pornită' : 'fabrici pornite'}`;
    $('#scStars').innerHTML = WS.map(w => { const s = G().ws[w.k].stars; return `<div>${w.icon} ${w.name}<b>${'⭐'.repeat(s)}${'☆'.repeat(3 - s)}</b></div>`; }).join('');
    $('#scBadges').innerHTML = BADGES.map(b => `<div class="sc-badge ${S.badges[b.id] ? '' : 'locked'}"><i>${b.icon}</i><div><b>${b.name}</b>${b.desc}</div></div>`).join('');
    $('#scToys').innerHTML = TOYS.map(t => `<div class="${S.toys[t] ? '' : 'missing'}" title="${S.toys[t] ? `${S.toys[t]} × ` : 'încă nedescoperită'}"><span>${t}</span>${S.toys[t] > 1 ? `<small>×${S.toys[t]}</small>` : ''}</div>`).join('');
    $('#dlgShowcase').showModal();
  }

  function confirmBox(title, text, yes) {
    return new Promise(resolve => {
      const d = $('#dlgConfirm');
      $('#confirmTitle').textContent = title; $('#confirmText').textContent = text; $('#confirmYes').textContent = yes;
      d.returnValue = '';
      d.addEventListener('close', () => resolve(d.returnValue === 'yes'), { once: true });
      d.showModal();
    });
  }
  const hasProgress = () => G().points > 0 || WS.some(w => G().ws[w.k].sess || G().ws[w.k].done);

  function newGame(level) {
    S.game = freshGame(level);
    save(); renderAll();
    santaSays(`O nouă tură în fabrică${S.name ? ', ' + S.name : ''}! Alege un atelier. Colecția și insignele tale rămân în vitrină.`);
  }

  /* ───────────────────────── comenzi ───────────────────────── */
  $('#btnCheck').addEventListener('click', onCheck);
  $('#btnNext').addEventListener('click', onNext);
  $('#btnHint').addEventListener('click', onHint);
  $('#btnBack').addEventListener('click', closeWorkshop);
  dlgWs.addEventListener('cancel', e => { e.preventDefault(); closeWorkshop(); });
  dlgWs.addEventListener('close', () => { if (cur) { cur = null; renderAll(); } });
  $('#btnSpeak').addEventListener('click', e => {
    if (!cur) return;
    const t = cur.task;
    const extra = ['choice', 'odd'].includes(t.t) ? ' Variantele sunt: ' + $$('.opt', $('#taskArea')).map(b => b.textContent).join(', ') + '.' : '';
    Voice.speak(t.q + extra, e.currentTarget);
  });
  $('#btnDoneOk').addEventListener('click', afterDone);
  $('#dlgDone').addEventListener('cancel', e => { e.preventDefault(); afterDone(); });

  $('#btnFinaleShowcase').addEventListener('click', () => { $('#dlgFinale').close(); openShowcase(); });
  $('#btnFinaleAgain').addEventListener('click', () => { $('#dlgFinale').close(); newGame(G().level); });
  $('#btnFinaleClose').addEventListener('click', () => $('#dlgFinale').close());
  $('#btnShowcase').addEventListener('click', () => { Sound.play('tap'); openShowcase(); });
  $('#btnShowcaseClose').addEventListener('click', () => $('#dlgShowcase').close());
  $('#btnHelp').addEventListener('click', () => { Sound.play('tap'); $('#dlgHelp').showModal(); });
  $('#btnNew').addEventListener('click', async () => {
    if (hasProgress() && !(await confirmBox('Începi un joc nou?', 'Atelierele și punctele acestui joc pornesc de la zero. Colecția de jucării și insignele rămân în vitrina ta.', 'Da, joc nou'))) return;
    newGame(G().level);
  });
  $('#level').addEventListener('change', async e => {
    const lvl = +e.target.value;
    if (lvl === G().level) return;
    if (hasProgress() && !(await confirmBox('Schimbi nivelul?', `Vei juca la nivelul „${LEVELS[lvl]}”. Atelierele acestui joc pornesc de la zero, dar colecția și insignele rămân.`, 'Da, schimbă'))) { e.target.value = String(G().level); return; }
    newGame(lvl);
  });
  $('#brandLink').addEventListener('click', e => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); });

  function applySettings() {
    $('#btnSound').setAttribute('aria-pressed', String(S.settings.sound));
    $('#btnSound b').textContent = S.settings.sound ? 'Sunet pornit' : 'Sunet oprit';
    $('#btnMusic').setAttribute('aria-pressed', String(S.settings.music));
    $('#btnMotion').setAttribute('aria-pressed', String(S.settings.reduce));
    document.body.classList.toggle('reduce-motion', S.settings.reduce);
    buildSnow();
  }
  $('#btnSound').addEventListener('click', () => {
    S.settings.sound = !S.settings.sound;
    if (!S.settings.sound) Sound.music(false); else { Sound.unlock(); Sound.play('tap'); if (S.settings.music) Sound.music(true); }
    save(); applySettings();
  });
  $('#btnMusic').addEventListener('click', () => {
    S.settings.music = !S.settings.music;
    if (S.settings.music && !S.settings.sound) S.settings.sound = true;
    Sound.music(S.settings.music);
    save(); applySettings();
  });
  $('#btnMotion').addEventListener('click', () => { S.settings.reduce = !S.settings.reduce; save(); applySettings(); });

  function buildSnow() {
    const layer = $('#snowLayer'); layer.innerHTML = '';
    if (S.settings.reduce) return;
    for (let i = 0; i < 36; i++) {
      const f = el('i'); const s = 3 + Math.random() * 5;
      f.style.left = Math.random() * 100 + 'vw'; f.style.setProperty('--s', s + 'px');
      f.style.setProperty('--t', 9 + Math.random() * 12 + 's'); f.style.setProperty('--d', -Math.random() * 20 + 's'); f.style.setProperty('--x', (Math.random() * 2 - 1) * 60 + 'px');
      layer.appendChild(f);
    }
  }

  // povestea de început
  $('#introForm').addEventListener('submit', e => {
    e.preventDefault();
    S.name = $('#introName').value.trim().slice(0, 24);
    const lvl = +($('input[name=introLevel]:checked')?.value ?? 2);
    S.intro = true;
    if (lvl !== G().level) S.game = freshGame(lvl);
    save(); $('#dlgIntro').close();
    Sound.unlock(); Sound.play('done');
    if (S.settings.music) Sound.music(true);
    renderAll();
  });
  $('#dlgIntro').addEventListener('close', () => { if (!S.intro) { S.intro = true; save(); renderAll(); } });

  // primul gest al utilizatorului deblochează sunetul (regula browserelor)
  addEventListener('pointerdown', () => { Sound.unlock(); if (S.settings.music) Sound.music(true); }, { once: true });

  /* ───────────────────────── pornire ───────────────────────── */
  applySettings();
  renderAll();
  if (!S.intro) {
    $('#introName').value = S.name;
    $$('input[name=introLevel]').forEach(r => { r.checked = +r.value === G().level; });
    $('#dlgIntro').showModal();
  } else if (G().finale) santaDefault();
})();
