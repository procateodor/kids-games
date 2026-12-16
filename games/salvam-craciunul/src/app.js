/* =========================================================
   SALVĂM CRĂCIUNUL – MISTERUL STELEI FURATE · V2.4
   Logica aplicației:
     1. Utilitare, sunet, voce, salvare
     2. Tragere și plasare (mouse, deget, creion) + atingere „piesă → loc” + tastatură
     3. Ecrane: copertă, alegerea clasei, harta probelor, proba, final
     4. Probele: puzzle, potrivire, harta satului, ordinea corectă, scrisoarea
     5. Recompense, diploma, protecție la erori
   ========================================================= */
(() => {
  'use strict';
  const C = window.CONTENT, A = window.ART;
  const $ = id => document.getElementById(id);
  const KEY = 'salvam-craciunul-v24';
  const DEFAULT_TEAMS = ['Echipa Fulgilor', 'Echipa Renilor', 'Echipa Clopoțeilor', 'Echipa Stelelor'];
  const LEVEL_INFO = [
    'Imagini mari, număr până la 10, indicii cu imagini.',
    'Numere până la 20 (100), ordonare, stânga – dreapta.',
    'Numere până la 1000, înmulțire, punctele cardinale.',
    'Tabla înmulțirii, coordonate pe hartă, logică.',
    'Operații în mai mulți pași, fracții, trasee pe hartă.'
  ];
  const ORD = ['prima', 'a doua', 'a treia', 'a patra', 'a cincea'];

  /* ───────── 1. Utilitare ───────── */
  const h = (s, ...v) => s.reduce((a, x, i) => a + x + (i < v.length ? v[i] : ''), '');
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const frag = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const icons = (root = document) => root.querySelectorAll('.ic-slot[data-icon]').forEach(s => { if (!s.firstChild) s.innerHTML = A.icon(s.dataset.icon); });
  let timers = [];
  const later = (fn, ms) => { const t = setTimeout(() => safe(fn), ms); timers.push(t); return t; };
  const clearTimers = () => { timers.forEach(clearTimeout); timers = []; if (tick) { clearInterval(tick); tick = null; } };
  let tick = null;
  const reduced = () => S.motion || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const plural = (n, one, many) => (n === 1 ? `1 ${one}` : n % 100 >= 20 || n % 100 === 0 && n ? `${n} de ${many}` : `${n} ${many}`);

  function toast(msg, ms = 2600) { const t = $('toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), ms); }
  function safe(fn) { try { return fn(); } catch (e) { report(e); } }
  function report(e) { console.error(e); toast('A apărut o mică problemă, dar puteți continua jocul.'); }
  window.addEventListener('error', e => { if (e.message && !/ResizeObserver/.test(e.message)) report(e.error || e.message); });
  window.addEventListener('unhandledrejection', e => report(e.reason));

  /* ───────── Sunet (sintetizat, fără fișiere) ───────── */
  const Snd = {
    ctx: null,
    unlock() { if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; } try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { this.ctx = null; } },
    tone(f, d = 0.15, type = 'sine', v = 0.18, at = 0, slide = 0) {
      const c = this.ctx; if (!c || !S.sound) return;
      const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g).connect(c.destination); o.start(t); o.stop(t + d + 0.05);
    },
    play(n) {
      safe(() => {
        const T = this.tone.bind(this);
        ({
          tap: () => T(660, 0.07, 'triangle', 0.1),
          pick: () => T(520, 0.09, 'triangle', 0.12, 0, 700),
          ok: () => { T(784, 0.12, 'sine', 0.16); T(1175, 0.2, 'sine', 0.14, 0.08); },
          bad: () => { T(220, 0.18, 'triangle', 0.14, 0, 170); },
          pop: () => T(900, 0.08, 'square', 0.06, 0, 300),
          chime: () => [1319, 1568, 2093].forEach((f, i) => T(f, 0.35, 'sine', 0.1, i * 0.07)),
          win: () => [523, 659, 784, 1047].forEach((f, i) => T(f, 0.3, 'triangle', 0.14, i * 0.11)),
          fanfare: () => [523, 659, 784, 659, 784, 1047, 1319].forEach((f, i) => T(f, 0.34, 'triangle', 0.15, i * 0.14)),
          whoosh: () => T(300, 0.4, 'sawtooth', 0.04, 0, 1200),
          tick: () => T(1200, 0.03, 'square', 0.04)
        })[n]?.();
      });
    }
  };

  /* ───────── Voce (citire cu voce tare, doar dacă există o voce românească) ───────── */
  let roVoice = null;
  function findVoice() { try { roVoice = speechSynthesis.getVoices().find(v => /^ro(-|_|$)/i.test(v.lang)) || null; } catch { roVoice = null; } updateSpeakBtn(); }
  if ('speechSynthesis' in window) { findVoice(); speechSynthesis.addEventListener?.('voiceschanged', findVoice); }
  function speak(text) { if (!roVoice || !text) return; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.voice = roVoice; u.lang = roVoice.lang; u.rate = 0.92; speechSynthesis.speak(u); } catch { /* fără voce */ } }
  let speakText = () => '';
  function updateSpeakBtn() { const b = $('btnSpeak'); if (b) b.hidden = !roVoice; }

  /* ───────── Starea jocului + salvare ───────── */
  const fresh = () => ({ v: 1, level: null, teams: [{ name: DEFAULT_TEAMS[0], stars: 0 }], timer: false, motion: false, sound: true, done: [false, false, false, false, false], stars: [0, 0, 0, 0, 0], bonus: 0, finished: false });
  let S = fresh();
  try { const raw = JSON.parse(localStorage.getItem(KEY) || 'null'); if (raw && raw.v === 1 && Array.isArray(raw.done) && raw.done.length === 5) S = { ...fresh(), ...raw }; } catch { /* stare nouă */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* stocare indisponibilă */ } };
  const doneCount = () => S.done.filter(Boolean).length;
  const teamOf = i => S.teams[i % S.teams.length];
  const nextProbe = () => S.done.findIndex(d => !d);

  /* ───────── 2. Tragere și plasare ─────────
     opt.item   – selectorul pieselor care se mută
     opt.target – selectorul locurilor în care se pun
     opt.drop(piesă, loc) – decide dacă mutarea este corectă
     Funcționează cu: tragere (mouse/deget/creion), atingere piesă → atingere loc, tastatură (Enter). */
  function makeDnD(root, opt) {
    let sel = null, drag = null, suppress = 0;
    const setSel = el => {
      if (sel) { sel.classList.remove('is-sel'); sel.setAttribute('aria-pressed', 'false'); }
      sel = el; root.classList.toggle('has-sel', !!el);
      if (el) { el.classList.add('is-sel'); el.setAttribute('aria-pressed', 'true'); opt.onSelect?.(el); }
    };
    const usable = it => it && root.contains(it) && !it.classList.contains('locked') && !it.disabled;
    const targetAt = (x, y) => { const e = document.elementFromPoint(x, y); const t = e && e.closest(opt.target); return t && root.contains(t) ? t : null; };
    const doDrop = (it, t) => { setSel(null); safe(() => opt.drop(it, t)); };
    // derulare automată când piesa este dusă la marginea de sus/jos a ecranului (tablete, Smartboard)
    function edgeScroll() {
      if (!drag || drag.raf) return;
      const step = () => {
        if (!drag || !drag.on) return;
        const m = 56, y = drag.py, v = y > innerHeight - m ? (y - innerHeight + m) / 3 : y < m ? -(m - y) / 3 : 0;
        if (!v) { drag.raf = 0; drag.edgeT = 0; return; }
        // pornește doar după o scurtă oprire la margine, ca să nu deruleze din greșeală
        const now = performance.now(); if (!drag.edgeT) drag.edgeT = now;
        if (now - drag.edgeT > 350) window.scrollBy(0, v);
        const t = targetAt(drag.px, drag.py);
        if (t !== drag.over) { drag.over?.classList.remove('is-over'); drag.over = t; t?.classList.add('is-over'); }
        drag.raf = requestAnimationFrame(step);
      };
      drag.raf = requestAnimationFrame(step);
    }
    function end(commit) {
      if (!drag) return;
      const d = drag; drag = null; if (d.raf) cancelAnimationFrame(d.raf);
      if (d.ghost) d.ghost.remove();
      d.it.classList.remove('is-dragging'); root.classList.remove('dragging');
      if (d.over) d.over.classList.remove('is-over');
      if (d.on) { suppress = performance.now() + 150; if (commit && d.over) doDrop(d.it, d.over); else if (commit) opt.onMiss?.(d.it); }
    }
    root.addEventListener('pointerdown', e => {
      if (e.button > 0 || drag) return;
      const it = e.target.closest(opt.item); if (!usable(it)) return;
      drag = { it, id: e.pointerId, x: e.clientX, y: e.clientY, on: false, ghost: null, over: null };
      try { it.setPointerCapture(e.pointerId); } catch { /* ignorat */ }
    });
    root.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.on) {
        if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) return;
        drag.on = true; Snd.unlock(); Snd.play('pick');
        const r = drag.it.getBoundingClientRect();
        const g = drag.it.cloneNode(true); g.removeAttribute('id'); g.classList.add('ghost'); g.classList.remove('is-sel');
        g.style.width = r.width + 'px'; g.style.height = r.height + 'px';
        drag.dx = drag.x - r.left; drag.dy = drag.y - r.top; drag.ghost = g; document.body.appendChild(g);
        drag.it.classList.add('is-dragging'); root.classList.add('dragging'); setSel(null);
      }
      e.preventDefault();
      drag.px = e.clientX; drag.py = e.clientY; edgeScroll();
      drag.ghost.style.transform = `translate(${e.clientX - drag.dx}px,${e.clientY - drag.dy}px) rotate(-2deg) scale(1.05)`;
      const t = targetAt(e.clientX, e.clientY);
      if (t !== drag.over) { drag.over?.classList.remove('is-over'); drag.over = t; t?.classList.add('is-over'); }
    });
    root.addEventListener('pointerup', e => { if (drag && e.pointerId === drag.id) end(true); });
    root.addEventListener('pointercancel', e => { if (drag && e.pointerId === drag.id) end(false); });
    root.addEventListener('lostpointercapture', e => { if (drag && e.pointerId === drag.id && drag.on) end(true); });
    root.addEventListener('click', e => {
      if (performance.now() < suppress) return;
      const it = e.target.closest(opt.item);
      if (it && root.contains(it)) {
        let host = it.closest(opt.target);
        if (host && opt.home && host.matches(opt.home)) host = null; // piesa stă încă în grămadă: nu este „așezată”
        if (sel && sel !== it && host && root.contains(host)) { doDrop(sel, host); return; }
        if (!usable(it)) return;
        Snd.unlock(); Snd.play('tap');
        if (sel === it) { setSel(null); if (host && opt.unplace) safe(() => opt.unplace(it)); } else if (host && opt.unplace && !sel) safe(() => opt.unplace(it)); else setSel(it);
        return;
      }
      const t = e.target.closest(opt.target);
      if (t && root.contains(t)) { if (sel) doDrop(sel, t); else opt.onEmptyTarget?.(t); }
    });
    root.addEventListener('keydown', e => {
      if (e.key === 'Escape') { setSel(null); return; }
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const t = e.target.closest?.(opt.target);
      if (t && e.target === t) { e.preventDefault(); if (sel) doDrop(sel, t); else opt.onEmptyTarget?.(t); }
    });
    return { select: setSel, get sel() { return sel; } };
  }
  /** Efecte mici: scuturare, strălucire */
  const shake = el => { if (!el) return; el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); setTimeout(() => el.classList.remove('shake'), 600); };
  const flash = (el, cls = 'glow', ms = 900) => { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); setTimeout(() => el.classList.remove(cls), ms); };
  function burst(el, n = 14) {
    if (reduced() || !el) return;
    const r = el.getBoundingClientRect(), cols = ['#ffd34d', '#ff6b7a', '#5aa9e6', '#6cc58c', '#fff'];
    for (let i = 0; i < n; i++) {
      const p = document.createElement('i'); p.className = 'spark';
      const a = (i / n) * Math.PI * 2, d = 50 + Math.random() * 70;
      p.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px;background:${cols[i % cols.length]};--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d}px`;
      document.body.appendChild(p); setTimeout(() => p.remove(), 900);
    }
  }

  /* ───────── 3. Ecrane ───────── */
  let screen = 'intro';
  function show(name) {
    clearTimers(); try { speechSynthesis.cancel(); } catch { /* fără voce */ }
    screen = name;
    document.querySelectorAll('.screen').forEach(s => { s.hidden = s.dataset.screen !== name; });
    $('statusBar').hidden = !(name === 'hub' || name === 'probe') || S.level == null;
    document.body.dataset.screen = name;
    updateStatus();
    window.scrollTo({ top: 0 });
    const h2 = document.querySelector(`[data-screen="${name}"] h1, [data-screen="${name}"] h2`); if (h2) { h2.tabIndex = -1; h2.focus({ preventScroll: true }); }
  }
  function updateStatus() {
    if (S.level == null) return;
    $('chipClass').textContent = C.CLASS_SHORT[S.level];
    const i = currentProbe != null && screen === 'probe' ? currentProbe : Math.max(0, nextProbe());
    $('chipTeam').textContent = S.teams.length > 1 ? `Joacă: ${teamOf(i).name}` : S.teams[0].name;
    $('miniStar').innerHTML = A.star(doneCount()) + `<b>${doneCount()}/5</b>`;
  }
  function snow(el, n = 36) {
    el.innerHTML = '';
    if (reduced()) return;
    for (let i = 0; i < n; i++) { const s = document.createElement('i'); const sz = 3 + Math.random() * 6; s.style.cssText = `left:${Math.random() * 100}%;width:${sz}px;height:${sz}px;animation-duration:${7 + Math.random() * 9}s;animation-delay:${-Math.random() * 14}s;opacity:${0.4 + Math.random() * 0.5}`; el.appendChild(s); }
  }

  /* — Coperta — */
  function showIntro() {
    $('introElf').innerHTML = A.character('elf', { cls: 'm-happy' });
    $('btnResume').hidden = !(S.level != null && (doneCount() > 0 || S.started));
    snow($('snowIntro'));
    show('intro');
  }

  /* — Alegerea clasei — */
  let draft = null;
  function showSetup() {
    draft = { level: S.level ?? null, teams: S.teams.map(t => t.name), timer: S.timer, motion: S.motion };
    renderSetup(); show('setup');
  }
  function renderSetup() {
    $('classCards').innerHTML = C.CLASSES.map((c, i) => h`<button class="class-card ${draft.level === i ? 'on' : ''}" type="button" role="radio" aria-checked="${draft.level === i}" data-level="${i}">
      <span class="cc-n">${i === 0 ? 'P' : ['', 'I', 'II', 'III', 'IV'][i]}</span><b>${c}</b><small>${LEVEL_INFO[i]}</small><span class="cc-grid">Puzzle ${C.PUZZLE[i].n} × ${C.PUZZLE[i].n}</span></button>`).join('');
    $('teamCount').innerHTML = [1, 2, 3, 4].map(n => `<button type="button" role="radio" class="seg-b ${draft.teams.length === n ? 'on' : ''}" aria-checked="${draft.teams.length === n}" data-n="${n}">${n === 1 ? 'O echipă' : `${n} echipe`}</button>`).join('');
    $('teamNames').innerHTML = draft.teams.map((t, i) => `<label class="tn"><span>Echipa ${i + 1}</span><input type="text" maxlength="28" value="${esc(t)}" data-i="${i}" autocomplete="off"></label>`).join('');
    $('optTimer').checked = draft.timer; $('optMotion').checked = draft.motion;
    $('btnGo').disabled = draft.level == null;
  }
  $('classCards').addEventListener('click', e => { const b = e.target.closest('[data-level]'); if (!b) return; Snd.unlock(); Snd.play('tap'); draft.level = +b.dataset.level; renderSetup(); $('classCards').querySelector(`[data-level="${draft.level}"]`).focus(); });
  $('teamCount').addEventListener('click', e => { const b = e.target.closest('[data-n]'); if (!b) return; Snd.play('tap'); const n = +b.dataset.n; while (draft.teams.length < n) draft.teams.push(DEFAULT_TEAMS[draft.teams.length]); draft.teams.length = n; renderSetup(); });
  $('teamNames').addEventListener('input', e => { const i = e.target.dataset.i; if (i != null) draft.teams[+i] = e.target.value; });
  $('optTimer').addEventListener('change', e => { draft.timer = e.target.checked; });
  $('optMotion').addEventListener('change', e => { draft.motion = e.target.checked; document.body.classList.toggle('calm', draft.motion); });
  $('btnSetupBack').addEventListener('click', () => showIntro());
  $('btnGo').addEventListener('click', () => {
    if (draft.level == null) { toast('Alegeți mai întâi clasa.'); return; }
    const changed = S.level !== draft.level || S.teams.length !== draft.teams.length;
    const names = draft.teams.map((t, i) => t.trim() || DEFAULT_TEAMS[i]);
    if (changed) { const keep = { sound: S.sound }; S = { ...fresh(), ...keep }; }
    S.level = draft.level; S.timer = draft.timer; S.motion = draft.motion; S.started = true;
    S.teams = names.map((n, i) => ({ name: n, stars: changed ? 0 : (S.teams[i]?.stars || 0) }));
    document.body.classList.toggle('calm', S.motion);
    save(); Snd.play('chime'); showHub();
  });

  /* — Harta probelor — */
  const PROBES = [
    { key: 'puzzle', icon: 'puzzle', name: 'Imaginea pierdută', title: 'Tabloul Crăciunului', story: 'Într-o rafală de vânt magic, tabloul care arăta Regatul Crăciunului s-a sfărâmat în bucăți. Refaceți-l și veți descoperi primul indiciu.', clue: 'În colțul tabloului se vede ceva ciudat: urme mici, înghețate, care pornesc de lângă Bradul Fermecat.' },
    { key: 'match', icon: 'numbers', name: 'Numerele magice', title: 'Sertarul cu exerciții', story: 'Spiridușul Contabil a găsit o cutie cu exerciții și rezultate amestecate. Doar potrivirile corecte deschid sertarul cu următorul indiciu.', clue: 'Sertarul s-a deschis! Înăuntru era un fulg de gheață care nu se topește. Cel care a luat steaua vine din lumea gheții…' },
    { key: 'map', icon: 'map', name: 'Harta secretă', title: 'Urmele de pe harta satului', story: 'Pe harta veche a satului, cineva a lăsat urme înghețate. Urmați indiciile pas cu pas și strângeți obiectele pierdute pe drum.', clue: 'Toate urmele duc la Peștera de Gheață. Acolo locuiește Morozel, spiridușul de gheață.' },
    { key: 'order', icon: 'balloon', name: 'Baloanele salvatoare', title: 'Piesele saniei', story: 'Vântul a ridicat în văzduh baloanele cu piesele saniei. Prindeți-le în ordinea cerută, ca spiridușii să poată repara sania!', clue: 'Sania a fost reparată! Moș Crăciun poate porni la drum de îndată ce Steaua de Aur se întoarce în vârful bradului.' },
    { key: 'letter', icon: 'letter', name: 'Ultima scrisoare', title: 'Mesajul care schimbă totul', story: 'În Peștera de Gheață, spiridușii au găsit o scrisoare ruptă în bucăți. Puneți fragmentele în ordine și aflați adevărul despre Steaua de Aur.', clue: 'Morozel nu a vrut să strice Crăciunul: se simțea singur. Steaua de Aur este ascunsă sub ramurile Bradului Fermecat!' }
  ];
  const SHORT = [
    ['Refaceți tabloul (2 × 2).', 'Potriviți obiectele numărate.', 'Găsiți locurile din imagini.', 'Atingeți cadourile în ordine.', 'Așezați scrisoarea în 3 rânduri.'],
    ['Refaceți tabloul (2 × 2).', 'Adunări și scăderi până la 20.', 'Numere, stânga și dreapta.', 'Ordonați numere până la 20.', 'Așezați scrisoarea în 4 rânduri.'],
    ['Refaceți tabloul (3 × 3).', 'Calcule până la 100, × și :.', 'Punctele cardinale.', 'Numere până la 1000.', 'Ordinea ideilor (5 fragmente).'],
    ['Refaceți tabloul (4 × 4).', 'Tabla înmulțirii, până la 1000.', 'Coordonate pe hartă.', 'Rezultate, ordinea alfabetică.', 'Scrisoarea în 6 fragmente.'],
    ['Refaceți tabloul (5 × 5).', 'Operații în mai mulți pași.', 'Trasee și raționament logic.', 'Fracții și numere mari.', 'Cuvinte de legătură (7 fragmente).']
  ];
  function showHub() {
    const nx = nextProbe();
    $('hubStar').innerHTML = A.star(doneCount(), { cls: 'big' }) + `<span>${doneCount()} din 5 bucăți</span>`;
    $('hubSub').textContent = nx < 0 ? 'Toate probele sunt rezolvate! Steaua de Aur vă așteaptă.' : `${C.CLASSES[S.level]} · Următoarea probă: ${PROBES[nx].name}${S.teams.length > 1 ? ` · joacă ${teamOf(nx).name}` : ''}.`;
    $('trail').innerHTML = PROBES.map((p, i) => {
      const st = S.done[i] ? 'done' : i === nx ? 'current' : 'locked';
      return h`<article class="station st-${st}" style="--i:${i}">
        <div class="st-badge">${st === 'locked' ? A.icon('lock') : A.icon(p.icon)}<span class="st-n">${i + 1}</span></div>
        <h3>${p.name}</h3><p>${SHORT[S.level][i]}</p>
        ${S.teams.length > 1 ? `<span class="st-team">${esc(teamOf(i).name)}</span>` : ''}
        <div class="st-stars" aria-label="${S.stars[i]} stele">${[0, 1, 2].map(k => A.icon('star', k < S.stars[i] ? 'on' : 'off')).join('')}</div>
        <button class="btn ${st === 'current' ? 'btn-gold' : 'btn-ghost'} btn-sm" type="button" data-open="${i}" ${st === 'locked' ? 'disabled' : ''}>${st === 'done' ? 'Joacă din nou' : st === 'current' ? 'Intră în probă' : 'Încuiată'}</button>
      </article>`;
    }).join('') + (nx < 0 ? `<article class="station st-final"><div class="st-badge">${A.icon('star')}</div><h3>Steaua de Aur</h3><p>Duceți steaua înapoi în vârful bradului!</p><button class="btn btn-gold btn-sm" type="button" id="btnToFinal">Spre final</button></article>` : '');
    $('scoreboard').innerHTML = S.teams.length > 1 || S.bonus ? `<h3>${A.icon('trophy')} Stelele echipelor</h3><ul>${S.teams.map(t => `<li><b>${esc(t.name)}</b><span>${A.icon('star', 'on')} ${t.stars}</span></li>`).join('')}${S.bonus ? `<li class="bonus"><b>Steluțe bonus găsite pe hartă</b><span>${S.bonus}</span></li>` : ''}</ul>` : '';
    show('hub');
  }
  $('trail').addEventListener('click', e => {
    const b = e.target.closest('[data-open]'); if (b && !b.disabled) { Snd.unlock(); Snd.play('tap'); openProbe(+b.dataset.open); return; }
    if (e.target.closest('#btnToFinal')) showFinal();
  });

  /* — Proba — */
  let currentProbe = null, P = null; // P = starea probei curente
  function openProbe(i) {
    clearTimers();
    currentProbe = i; const p = PROBES[i];
    P = { i, mistakes: 0, hints: 0, finished: false };
    $('probeK').textContent = `Proba ${i + 1} din 5 · ${p.name}`;
    $('probeTitle').textContent = p.title;
    $('probeStory').textContent = p.story;
    $('probeSteps').innerHTML = PROBES.map((q, k) => `<li class="${S.done[k] ? 'done' : ''} ${k === i ? 'now' : ''}" title="${q.name}">${A.icon(S.done[k] ? 'check' : q.icon)}</li>`).join('');
    $('narrChar').innerHTML = A.character(i === 4 ? 'morozel' : 'elf', { cls: i === 4 ? 'm-sad' : 'm-idle' });
    setFeedback('');
    $('play').className = `play play-${p.key}`;
    show('probe');
    try { [renderPuzzle, renderMatch, renderMap, renderOrder, renderLetter][i](); } catch (e) {
      report(e);
      $('play').innerHTML = '<div class="fallback"><p>Proba nu s-a putut încărca. Apăsați butonul pentru a încerca din nou.</p><button class="btn btn-gold" type="button" id="btnRetryProbe">Reîncarcă proba</button></div>';
      $('btnRetryProbe').onclick = () => openProbe(i);
    }
    icons($('scrProbe'));
    updateSpeakBtn();
  }
  function setInstr(t) { $('probeInstr').innerHTML = t; }
  function setFeedback(t, kind = '') { const f = $('feedback'); f.className = `feedback ${kind}`; f.innerHTML = t; if (t) { clearTimeout(setFeedback.t); if (kind === 'bad') setFeedback.t = setTimeout(() => { if (f.innerHTML === t) { f.className = 'feedback'; f.innerHTML = ''; } }, 4200); } }
  function mood(m, ms = 1600) { const c = $('narrChar').querySelector('.char'); if (!c) return; c.classList.remove('m-idle', 'm-happy', 'm-sad', 'm-think', 'm-wow', 'm-cheer'); c.classList.add(m); clearTimeout(mood.t); if (ms) mood.t = setTimeout(() => { c.classList.remove(m); c.classList.add(currentProbe === 4 && !P?.finished ? 'm-sad' : 'm-idle'); }, ms); }
  function actions(list) {
    $('probeActions').innerHTML = list.map(a => `<button class="btn ${a.cls || 'btn-ghost'}" type="button" data-act="${a.id}">${a.icon ? `<span class="ic-slot" data-icon="${a.icon}"></span>` : ''}${a.label}</button>`).join('');
    icons($('probeActions'));
    $('probeActions').onclick = e => { const b = e.target.closest('[data-act]'); if (!b) return; Snd.unlock(); const a = list.find(x => x.id === b.dataset.act); if (a) safe(a.fn); };
  }
  const wrong = (msg, el) => { P.mistakes++; Snd.play('bad'); setFeedback(msg, 'bad'); mood('m-think'); shake(el); };
  const right = (msg, el) => { Snd.play('ok'); if (msg) setFeedback(msg, 'ok'); mood('m-happy', 900); if (el) flash(el, 'glow'); };
  const useHint = () => { P.hints++; Snd.play('chime'); };
  $('btnToMap').addEventListener('click', () => { Snd.play('tap'); currentProbe = null; showHub(); });
  $('btnSpeak').addEventListener('click', () => { Snd.unlock(); speak(speakText() || `${$('probeStory').textContent} ${$('probeInstr').textContent}`); });

  /** Încheierea unei probe: stele, recompensă, salvare */
  function complete(extra = '') {
    if (P.finished) return; P.finished = true; clearTimers();
    const errs = P.mistakes + P.hints;
    const lim = P.lenient || 4;
    const stars = errs <= 1 ? 3 : errs <= lim ? 2 : 1;
    const i = P.i, first = !S.done[i];
    if (first) { teamOf(i).stars += stars; } else if (stars > S.stars[i]) { teamOf(i).stars += stars - S.stars[i]; }
    S.stars[i] = Math.max(S.stars[i], stars); S.done[i] = true; save();
    mood('m-cheer', 0); Snd.play('win');
    later(() => reward(i, stars, extra), reduced() ? 300 : 1300);
  }
  function reward(i, stars, extra) {
    const d = $('dlgReward'), n = doneCount();
    $('rwStar').innerHTML = A.star(n, { cls: 'big pop-last' });
    $('rwTitle').textContent = n === 5 ? 'Steaua de Aur este întreagă!' : `Ați recuperat ${ORD[n - 1]} bucată din Stea!`;
    $('rwStars').innerHTML = [0, 1, 2].map(k => `<span class="${k < stars ? 'on' : 'off'}" style="--k:${k}">${A.icon('star')}</span>`).join('');
    $('rwText').textContent = `${S.teams.length > 1 ? `${teamOf(i).name} a câștigat ` : 'Ați câștigat '}${plural(stars, 'stea', 'stele')}. ${stars === 3 ? 'Fără greșeli! Bravo!' : stars === 2 ? 'Foarte bine lucrat!' : 'Ați dus proba la capăt cu răbdare. Bravo!'}`;
    $('rwClue').innerHTML = `<span class="ic-slot" data-icon="hint"></span><p><b>Indiciul descoperit:</b> ${PROBES[i].clue}${extra ? ` ${extra}` : ''}</p>`;
    const last = n === 5;
    $('rwNext').innerHTML = last ? `${A.icon('star')} Ducem Steaua acasă` : `${A.icon('map')} Înapoi pe hartă`;
    let again = d.querySelector('#rwAgain');
    if (!again) { again = frag('<button class="btn btn-ghost" id="rwAgain" type="button"></button>'); $('rwNext').before(again); }
    again.innerHTML = `${A.icon('retry')} Mai jucăm o dată`;
    icons(d);
    d.dataset.next = last ? 'final' : 'hub';
    d.returnValue = ''; d.showModal(); Snd.play(last ? 'fanfare' : 'chime');
    burst($('rwStar'), 20);
  }
  $('rwNext').addEventListener('click', () => $('dlgReward').close('next'));
  $('dlgReward').addEventListener('click', e => { if (e.target.closest('#rwAgain')) $('dlgReward').close('again'); });
  $('dlgReward').addEventListener('close', () => {
    const d = $('dlgReward');
    if (d.returnValue === 'again') { openProbe(currentProbe); return; }
    currentProbe = null;
    if (d.dataset.next === 'final') showFinal(); else showHub();
  });

  /* ───────── 4a. PROBA 1 – PUZZLE ───────── */
  function pieceStyle(k, n, crop) {
    const [x, y, s] = crop, i = k % n, j = Math.floor(k / n), q = n / s;
    const px = s >= 0.999 ? (n > 1 ? (i / (n - 1)) * 100 : 0) : ((x * q + i) / (q - 1)) * 100;
    const py = s >= 0.999 ? (n > 1 ? (j / (n - 1)) * 100 : 0) : ((y * q + j) / (q - 1)) * 100;
    return `background-size:${q * 100}% ${q * 100}%;background-position:${px.toFixed(3)}% ${py.toFixed(3)}%`;
  }
  function cropStyle(crop) { const [x, y, s] = crop, q = 1 / s; return s >= 0.999 ? 'background-size:100% 100%;background-position:0 0' : `background-size:${q * 100}% ${q * 100}%;background-position:${((x * q) / (q - 1)) * 100}% ${((y * q) / (q - 1)) * 100}%`; }
  function renderPuzzle() {
    const L = S.level, cfg = C.PUZZLE[L], n = cfg.n, N = n * n;
    P.lenient = Math.max(4, Math.round(N / 4));
    setInstr(`Trageți fiecare piesă la locul ei <b>sau</b> atingeți o piesă, apoi locul potrivit. Tabloul are <b>${n} × ${n} = ${N} piese</b>.`);
    speakText = () => `Refaceți tabloul. Trageți fiecare piesă la locul ei, sau atingeți o piesă și apoi locul potrivit.`;
    let order = C.shuffle([...Array(N).keys()]);
    if (order.every((v, k) => v === k)) order = order.reverse();
    const play = $('play');
    play.innerHTML = h`<div class="pz" style="--n:${n}">
      <div class="pz-board-wrap"><div class="pz-board ${L <= 1 ? 'guided' : ''}" id="pzBoard" role="group" aria-label="Tabla puzzle-ului, ${N} locuri">
        <div class="pz-guide" style="${cropStyle(cfg.crop)}"></div>
        ${[...Array(N).keys()].map(k => `<div class="pz-slot" data-k="${k}" tabindex="0" role="button" aria-label="Locul ${Math.floor(k / n) + 1}, ${(k % n) + 1}"></div>`).join('')}
      </div><div class="pz-name" id="pzName">${esc(cfg.name)}</div></div>
      <div class="pz-tray" id="pzTray" aria-label="Piesele amestecate">${order.map(k => `<button type="button" class="pz-piece" data-k="${k}" aria-pressed="false" aria-label="Piesa ${k + 1}" style="${pieceStyle(k, n, cfg.crop)}"></button>`).join('')}</div>
    </div>`;
    let placed = 0;
    const dnd = makeDnD(play, {
      item: '.pz-piece', target: '.pz-slot',
      drop(pc, slot) {
        if (slot.classList.contains('filled')) { Snd.play('bad'); setFeedback('Acest loc este deja completat. Alegeți un loc liber.', 'bad'); shake(slot); return; }
        if (pc.dataset.k === slot.dataset.k) {
          slot.appendChild(pc); pc.classList.add('locked'); pc.tabIndex = -1; pc.setAttribute('aria-disabled', 'true'); pc.setAttribute('aria-pressed', 'false'); slot.classList.add('filled'); slot.removeAttribute('tabindex');
          placed++; right(placed === N ? '' : ['Perfect!', 'Exact acolo!', 'Bravo!', 'Se potrivește!'][placed % 4] + ` (${placed} din ${N})`, slot);
          if (placed === N) finish();
        } else { wrong('Piesa nu se potrivește aici. Uitați-vă la culori și la margini, apoi încercați alt loc.', slot); flash(slot, 'bad-flash', 700); shake(pc); }
      },
      onEmptyTarget(slot) { if (!slot.classList.contains('filled')) setFeedback('Mai întâi alegeți o piesă din grămadă, apoi atingeți acest loc.'); }
    });
    function finish() {
      $('pzBoard').classList.add('done'); $('pzName').classList.add('on'); burst($('pzBoard'), 24);
      setFeedback(`Tabloul este refăcut: <b>${esc(cfg.name)}</b>!`, 'ok');
      actions([{ id: 'pv', label: 'Vezi imaginea întreagă', icon: 'eye', fn: preview }]);
      complete();
    }
    function preview() { $('pvImg').innerHTML = `<div class="pv-pic" style="${cropStyle(cfg.crop)}"></div><p>${esc(cfg.name)}</p>`; $('dlgPreview').showModal(); }
    actions([
      { id: 'pv', label: 'Vezi imaginea întreagă', icon: 'eye', fn: preview },
      { id: 'hint', label: 'Ajutor', icon: 'hint', fn: () => {
        if (P.finished) return;
        const pc = $('pzTray').querySelector('.pz-piece:not(.locked)'); if (!pc) return;
        useHint(); dnd.select(pc); const slot = $('pzBoard').querySelector(`.pz-slot[data-k="${pc.dataset.k}"]`); flash(slot, 'hint-pulse', 2400);
        setFeedback('Piesa aleasă este evidențiată. Locul ei strălucește pe tablă: atingeți-l sau trageți piesa acolo.');
      } }
    ]);
  }
  $('dlgPreview').addEventListener('click', e => { if (e.target.closest('[data-close]') || e.target === $('dlgPreview')) $('dlgPreview').close(); });

  /* ───────── 4b. PROBA 2 – POTRIVIRE EXERCIȚIU → REZULTAT ───────── */
  function countersHtml(it) {
    if (it.op === '+') return `${A.counters(it.a)}<b class="op">+</b>${A.counters(it.b)}`;
    const el = frag(A.counters(it.a)); [...el.children].slice(it.a - it.b).forEach(s => s.classList.add('out'));
    return `${el.outerHTML}<span class="sr">${it.a} minus ${it.b}</span>`;
  }
  function renderMatch() {
    const L = S.level, items = C.genMatch(L);
    setInstr(L === 0
      ? 'Numărați cadourile. Trageți numărul potrivit lângă fiecare desen <b>sau</b> atingeți numărul, apoi desenul. Cadourile tăiate sunt luate.'
      : 'Calculați. Trageți fiecare rezultat lângă exercițiul lui <b>sau</b> atingeți rezultatul, apoi exercițiul.');
    speakText = () => (L === 0 ? 'Numărați cadourile și puneți numărul potrivit lângă fiecare desen. Cadourile tăiate sunt luate.' : 'Calculați și puneți fiecare rezultat lângă exercițiul lui.');
    const res = C.shuffle(items.map(x => x));
    const play = $('play');
    play.innerHTML = h`<div class="mt">
      <div class="mt-box" id="mtBox"><div class="mt-lid" aria-hidden="true"></div>
        <ul class="mt-list">${items.map(it => `<li class="mt-row" data-id="${it.id}"><div class="mt-ex">${it.pic ? `<span class="pics">${countersHtml(it)}</span><span class="mt-txt small">${esc(it.txt)}</span>` : `<span class="mt-txt">${esc(it.txt)}</span>`}</div><span class="mt-eq">=</span><div class="mt-pocket" data-id="${it.id}" tabindex="0" role="button" aria-label="Rezultatul pentru ${esc(it.txt)}"><span class="q">?</span></div></li>`).join('')}</ul>
      </div>
      <div class="mt-tray" id="mtTray" aria-label="Rezultatele">${res.map(it => `<button type="button" class="mt-chip" data-id="${it.id}" aria-pressed="false">${esc(it.rtxt ?? C.fmt(it.r))}</button>`).join('')}</div>
    </div>`;
    let ok = 0;
    makeDnD(play, {
      item: '.mt-chip', target: '.mt-pocket',
      drop(chip, pocket) {
        if (pocket.classList.contains('filled')) { Snd.play('bad'); setFeedback('Acest exercițiu are deja rezultatul corect.', 'bad'); return; }
        const it = items.find(x => String(x.id) === pocket.dataset.id), val = items.find(x => String(x.id) === chip.dataset.id);
        if (val.r === it.r) {
          pocket.innerHTML = ''; pocket.appendChild(chip); chip.classList.add('locked'); chip.tabIndex = -1; chip.setAttribute('aria-disabled', 'true'); pocket.classList.add('filled'); pocket.closest('.mt-row').classList.add('ok'); pocket.removeAttribute('tabindex');
          ok++; right(ok < items.length ? `Corect: ${esc(it.txt)} = ${esc(val.rtxt ?? C.fmt(val.r))}` : '', pocket.closest('.mt-row'));
          if (ok === items.length) { $('mtBox').classList.add('open'); burst($('mtBox'), 22); setFeedback('Toate perechile sunt corecte! Sertarul magic s-a deschis.', 'ok'); actions([]); complete(); }
        } else {
          wrong(L === 0 ? `Mai numărați o dată cadourile din acest desen. Nu sunt ${esc(C.fmt(val.r))}.` : `${esc(it.txt)} nu face ${esc(C.fmt(val.r))}. Mai calculați o dată!`, pocket.closest('.mt-row'));
          flash(pocket, 'bad-flash', 700);
        }
      },
      onEmptyTarget(p) { if (!p.classList.contains('filled')) setFeedback('Mai întâi alegeți un rezultat de jos, apoi atingeți exercițiul.'); }
    });
    actions([{ id: 'hint', label: 'Ajutor', icon: 'hint', fn: () => {
      const row = [...play.querySelectorAll('.mt-row:not(.ok)')][0]; if (!row) return;
      useHint(); const it = items.find(x => String(x.id) === row.dataset.id);
      flash(row, 'hint-pulse', 2400);
      setFeedback(L === 0 ? (it.op === '+' ? `Numărați toate cadourile împreună: ${it.a} și încă ${it.b}.` : `Erau ${it.a} cadouri și s-au luat ${it.b}. Numărați cadourile netăiate.`)
        : `Pentru „${esc(it.txt)}”: ${hintFor(it)}`);
    } }]);
  }
  function hintFor(it) {
    const t = it.txt;
    if (/\(/.test(t)) return 'calculați întâi ce este în paranteză.';
    if (/[×:].*[+−]|[+−].*[×:]/.test(t)) return 'înmulțirea și împărțirea se fac înaintea adunării și scăderii.';
    if (/×/.test(t)) return 'gândiți-vă la adunarea repetată sau la tabla înmulțirii.';
    if (/:/.test(t)) return 'căutați numărul care, înmulțit cu împărțitorul, dă deîmpărțitul.';
    if (/−/.test(t)) return 'scădeți pe rând: întâi zecile, apoi unitățile (sau sutele, zecile, unitățile).';
    return 'adunați pe rând: unitățile, apoi zecile.';
  }

  /* ───────── 4c. PROBA 3 – HARTA SATULUI ───────── */
  const placeOf = id => C.PLACES.find(p => p.id === id);
  const cellName = p => `${C.COLS[p.c]}${p.r + 1}`;
  function renderMap() {
    const L = S.level, M = C.genMap(L);
    P.map = M; // folosit și de testele automate
    P.lenient = 3 + M.steps.length;
    let step = 0, hintLvl = 0;
    setInstr(L === 0 ? 'Priviți imaginea din indiciu și atingeți pe hartă locul potrivit.' : 'Citiți indiciul și atingeți pe hartă locul potrivit. Nordul este sus, ca pe roza vânturilor.');
    const play = $('play');
    play.innerHTML = h`<div class="mp">
      <div class="mp-map ${M.showGrid ? 'show-grid' : ''} ${M.showNumbers ? '' : 'no-nums'}" id="mpMap">${A.villageMap()}</div>
      <aside class="mp-side">
        <div class="mp-clue" id="mpClue" aria-live="polite"></div>
        <div class="mp-compass">${A.compass()}<p>${L <= 1 ? 'Sus este nordul (N), jos este sudul (S).' : 'N – nord (sus) · S – sud (jos) · E – est (dreapta) · V – vest (stânga)'}</p></div>
        <div class="mp-bag"><h4>Obiecte găsite</h4><div class="mp-found" id="mpFound"></div></div>
      </aside>
    </div>`;
    const svg = play.querySelector('svg');
    if (M.showNumbers) Object.entries(M.numbers).forEach(([id, n]) => { const t = svg.querySelector(`#num-${id}`); if (t) t.textContent = n; });
    // celulele (zone de atingere accesibile)
    const NS = 'http://www.w3.org/2000/svg', layer = document.createElementNS(NS, 'g'); layer.setAttribute('class', 'cells');
    C.PLACES.forEach(p => { const r = document.createElementNS(NS, 'rect'); Object.entries({ x: p.c * 200 + 3, y: p.r * 200 + 3, width: 194, height: 194, rx: 14, class: 'cell', tabindex: 0, role: 'button', 'data-place': p.id, 'aria-label': `${M.showGrid ? cellName(p) + ', ' : ''}${p.name}` }).forEach(([k, v]) => r.setAttribute(k, v)); layer.appendChild(r); });
    svg.insertBefore(layer, svg.querySelector('#mapSparkles'));
    // steluțe bonus, discrete
    const spark = svg.querySelector('#mapSparkles');
    C.shuffle(C.PLACES.filter(p => p.id !== 'pestera')).slice(0, 2).forEach((p, k) => {
      const g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'bonus'); g.setAttribute('transform', `translate(${p.c * 200 + (k ? 34 : 166)},${p.r * 200 + 30})`); g.setAttribute('tabindex', '0'); g.setAttribute('role', 'button'); g.setAttribute('aria-label', 'Steluță ascunsă'); g.innerHTML = `<circle r="22" fill="transparent"/>${A.sparkle()}`; spark.appendChild(g);
    });
    function renderClue() {
      const s = M.steps[step];
      const vis = s.picture ? `<div class="mp-pic">${A.placeThumb(s.picture)}</div>` : s.color ? `<div class="mp-color"><i style="background:${A.ROOF[s.color]}"></i>${s.color}</div>` : '';
      $('mpClue').innerHTML = h`<div class="mp-k">Indiciul ${step + 1} din ${M.steps.length}</div>
        <ol class="mp-dots">${M.steps.map((x, k) => `<li class="${k < step ? 'done' : k === step ? 'now' : ''}"></li>`).join('')}</ol>
        ${vis}<p class="mp-txt">${esc(s.text)}</p>
        ${s.logic ? `<ul class="mp-conds">${s.conds.map(c => `<li>${esc(c)}</li>`).join('')}</ul>` : ''}`;
      speakText = () => s.text;
    }
    function hintText(s) {
      switch (s.kind) {
        case 'picture': return 'Comparați imaginea cu desenele de pe hartă: forma, culoarea acoperișului, ce se află în jur.';
        case 'color': return `Căutați o casă al cărei acoperiș este ${s.target.color}.`;
        case 'side': return 'Găsiți întâi locul numit în indiciu. Apoi priviți în partea cerută (stânga sau dreapta), pe același rând.';
        case 'number': return 'Calculați întâi rezultatul. Apoi citiți numerele scrise pe case.';
        case 'compass': return 'Nordul este sus, sudul jos, estul la dreapta, vestul la stânga. Găsiți întâi locul numit în indiciu.';
        case 'coord': case 'coordCalc': return 'Literele (coloanele) sunt sus, cifrele (rândurile) sunt în stânga. Mergeți pe coloană în jos până la rândul potrivit.';
        case 'path': return 'Puneți degetul pe locul de pornire și mutați-l pătrățel cu pătrățel: estul este la dreapta, sudul este în jos.';
        case 'logic': return 'Luați condițiile pe rând și tăiați în gând locurile care nu le respectă.';
        default: return 'Urmele de gheață duc spre nordul satului.';
      }
    }
    function why(s, p) {
      const t = s.target;
      if (s.kind === 'logic') { const bad = s.conds.filter((c, k) => !s.checks[k](p)); return `${p.name[0].toUpperCase() + p.name.slice(1)} nu respectă condiția: „${bad.join('”, „')}”.`; }
      if (s.grid || s.kind === 'coord' || s.kind === 'coordCalc' || s.kind === 'path') return `Ați ales pătrățelul ${cellName(p)} (${p.name}). ${p.c !== t.c ? 'Verificați coloana (literele de sus).' : 'Coloana este bună! Verificați rândul (cifrele din stânga).'}`;
      if (s.kind === 'number') return p.kind === 'casa' && M.showNumbers ? `Pe această casă scrie ${M.numbers[p.id]}. Refaceți calculul și comparați.` : 'Căutați printre case: numerele sunt scrise pe tăblițele caselor.';
      if (s.kind === 'color') return p.kind === 'casa' ? `Acoperișul acestei case este ${p.color}. Căutați altă culoare.` : 'Căutați o casă cu acoperiș colorat.';
      if (s.kind === 'compass') return 'Nu aici. Priviți roza vânturilor: N este sus, S jos, E la dreapta, V la stânga.';
      if (s.kind === 'side') return 'Nu aici. Găsiți locul numit în indiciu și uitați-vă imediat lângă el, pe același rând.';
      if (s.kind === 'final') return L >= 3 ? 'Nu aici. Găsiți turnul cu ceas și mergeți un pătrățel spre est.' : 'Nu aici. Peștera de Gheață este sus, în nordul hărții.';
      return 'Nu este acesta. Priviți încă o dată imaginea indiciului.';
    }
    function choose(id) {
      if (P.finished) return;
      const s = M.steps[step], p = placeOf(id);
      const cell = svg.querySelector(`.cell[data-place="${id}"]`);
      if (id === s.target.id) {
        cell.classList.add('found');
        const f = svg.querySelector(`#find-${id}`); f.innerHTML = A.findArt(s.find.id); f.classList.add('show');
        Snd.play('chime'); mood('m-wow', 1200); burst(cell, 12);
        $('mpFound').insertAdjacentHTML('beforeend', `<span class="fd" title="${esc(s.find.name)}"><svg viewBox="-30 -30 60 60">${A.findArt(s.find.id)}</svg></span>`);
        svg.querySelectorAll('.cell.hl,.cell.hint-target').forEach(c => c.classList.remove('hl', 'hint-target'));
        hintLvl = 0; step++;
        if (step >= M.steps.length) { setFeedback(`Ați găsit ${esc(s.find.name)} chiar la intrarea în Peștera de Gheață! Urmele se opresc aici.`, 'ok'); actions([]); complete(); }
        else { setFeedback(`Ați găsit ${esc(s.find.name)} lângă ${esc(p.name)}! Urmează indiciul ${step + 1}.`, 'ok'); later(renderClue, 500); }
      } else { wrong(why(s, p), cell); cell.classList.add('miss'); setTimeout(() => cell.classList.remove('miss'), 900); }
    }
    svg.addEventListener('click', e => {
      Snd.unlock();
      const b = e.target.closest('.bonus'); if (b) { b.remove(); S.bonus = (S.bonus || 0) + 1; save(); Snd.play('chime'); toast('Ați găsit o steluță ascunsă! Bonus pentru curioși.'); return; }
      const c = e.target.closest('.cell'); if (c) choose(c.dataset.place);
    });
    svg.addEventListener('keydown', e => { if (e.key !== 'Enter' && e.key !== ' ') return; const c = e.target.closest('.cell,.bonus'); if (!c) return; e.preventDefault(); c.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
    renderClue();
    actions([{ id: 'hint', label: 'Indiciu ajutător', icon: 'hint', fn: () => {
      if (P.finished) return;
      const s = M.steps[step]; useHint(); hintLvl++;
      if (hintLvl === 1) setFeedback(hintText(s));
      else if (hintLvl === 2) {
        const t = s.target; svg.querySelectorAll('.cell').forEach(c => { const p = placeOf(c.dataset.place); if (p.r === t.r) c.classList.add('hl'); });
        setFeedback(`Locul căutat se află pe rândul evidențiat${M.showGrid ? ` (rândul ${t.r + 1})` : ''}.`);
      } else { svg.querySelector(`.cell[data-place="${s.target.id}"]`).classList.add('hint-target'); setFeedback('Priviți locul care strălucește pe hartă.'); }
    } }]);
  }

  /* ───────── 4d. PROBA 4 – ORDINEA CORECTĂ (baloanele salvatoare) ───────── */
  function renderOrder(msg) {
    clearTimers();
    const L = S.level, O = C.genOrder(L);
    P.order = O;
    let pos = 0;
    setInstr(`<b>${esc(O.rule)}</b> Baloanele rămân pe cer, așa că le puteți compara oricând.`);
    speakText = () => O.rule;
    const n = O.items.length, cols = n <= 4 ? n : n <= 6 ? 3 : 4, rows = Math.ceil(n / cols);
    const slots = C.shuffle([...Array(cols * rows).keys()]).slice(0, n);
    const play = $('play');
    play.innerHTML = h`<div class="bl">
      <div class="bl-rule"><span class="ic-slot" data-icon="balloon"></span><b>${esc(O.short)}</b>${S.timer ? `<div class="bl-timer" id="blTimer"><i style="--t:${O.time}s"></i><span id="blTime">${O.time} s</span></div>` : ''}</div>
      <div class="bl-sky" id="blSky">
        ${O.items.map((it, k) => { const sl = slots[k], c = sl % cols, r = Math.floor(sl / cols); const jx = (Math.random() - 0.5) * (36 / cols), jy = (Math.random() - 0.5) * 10; return `<button type="button" class="balloon" data-id="${it.id}" style="left:${8 + ((c + 0.5) / cols) * 84 + jx}%;top:${(rows === 1 ? 44 : 24 + (r / (rows - 1)) * 44) + jy}%;--d:${(Math.random() * 3).toFixed(2)}s" aria-label="${esc(it.label || (it.kind === 'gift' ? 'cadou' : it.kind === 'dots' ? `${it.value} steluțe` : `${it.value} clopoței`))}">${A.balloon(it, k)}</button>`; }).join('')}
      </div>
      <div class="bl-basket"><span class="bl-k">Piesele saniei, în ordine:</span><ol class="bl-seq" id="blSeq">${O.order.map((_, k) => `<li><span>${k + 1}</span></li>`).join('')}</ol></div>
      <div class="bl-sleigh" id="blSleigh" aria-hidden="true">${A.sleigh()}</div>
    </div>`;
    icons(play);
    if (msg) setFeedback(msg);
    $('blSky').addEventListener('click', e => {
      const b = e.target.closest('.balloon'); if (!b || b.classList.contains('caught') || P.finished) return;
      Snd.unlock();
      const it = O.items.find(x => String(x.id) === b.dataset.id);
      if (it.trap) { wrong(esc(O.trapWhy || 'Acest balon nu respectă regula.'), b); b.classList.add('trap-seen'); return; }
      if (it.id === O.order[pos]) {
        b.classList.add('caught'); Snd.play('pop');
        const li = $('blSeq').children[pos]; li.innerHTML = `<span>${pos + 1}</span>${A.balloon(it, O.items.indexOf(it))}`; li.classList.add('got'); flash(li, 'glow');
        pos++;
        if (pos === O.order.length) {
          clearInterval(tick); tick = null;
          $('blSleigh').classList.add('go'); Snd.play('whoosh'); setFeedback('Toate piesele au fost prinse în ordinea corectă! Sania pornește la drum.', 'ok'); actions([]); complete();
        } else right(['Corect!', 'Exact!', 'Bravo!', 'Așa da!'][pos % 4]);
      } else wrong(`Nu încă. ${esc(O.why)}`, b);
    });
    actions([
      { id: 'hint', label: 'Ajutor', icon: 'hint', fn: () => { if (P.finished) return; useHint(); const b = $('blSky').querySelector(`.balloon[data-id="${O.order[pos]}"]`); flash(b, 'hint-pulse', 2400); setFeedback(`${esc(O.why)} Balonul care urmează strălucește.`); } },
      { id: 'new', label: 'Alte baloane', icon: 'retry', fn: () => renderOrder('Vântul a adus baloane noi.') }
    ]);
    if (S.timer) {
      let left = O.time;
      tick = setInterval(() => safe(() => {
        if (P.finished || screen !== 'probe') { clearInterval(tick); tick = null; return; }
        left--; const t = $('blTime'); if (t) t.textContent = `${left} s`;
        if (left <= 10 && left > 0) Snd.play('tick');
        if (left <= 0) { clearInterval(tick); tick = null; Snd.play('whoosh'); renderOrder('Timpul a expirat! Vântul a adus baloane noi. Încercați din nou, fără grabă.'); }
      }), 1000);
    }
  }

  /* ───────── 4e. PROBA 5 – SCRISOAREA FINALĂ ───────── */
  const LETTER_PICS = { hello: 'hand', star: 'star', hearts: 'people' };
  function renderLetter() {
    const L = S.level, Lt = C.LETTERS[L], parts = Lt.parts, n = parts.length;
    const immediate = L <= 2;
    P.lenient = n;
    setInstr(immediate
      ? 'Trageți fiecare fragment pe rândul potrivit <b>sau</b> atingeți fragmentul, apoi rândul. Începeți cu salutul!'
      : 'Așezați fragmentele pe rânduri (trageți sau atingeți), apoi apăsați <b>„Verifică scrisoarea”</b>. Un fragment pus greșit se poate muta oricând.');
    speakText = () => (L === 0 ? `Scrisoarea lui Morozel. ${parts.join(' ')}` : $('probeInstr').textContent);
    let order = C.shuffle([...Array(n).keys()]);
    if (order.every((v, k) => v === k)) order = order.reverse();
    const fragHtml = k => `<button type="button" class="lt-frag" data-k="${k}" aria-pressed="false">${Lt.pics ? `<span class="lt-pic">${A.icon(LETTER_PICS[Lt.pics[k]])}</span>` : ''}<span class="lt-t">${esc(parts[k])}</span></button>`;
    const play = $('play');
    play.innerHTML = h`<div class="lt">
      <div class="lt-paper" id="ltPaper"><div class="lt-head"><span class="lt-seal" aria-hidden="true">${A.icon('star')}</span>Scrisoarea lui Morozel</div>
        <ol class="lt-lines">${parts.map((_, k) => `<li class="lt-line" data-i="${k}" tabindex="0" role="button" aria-label="Rândul ${k + 1}"><span class="lt-n">${k + 1}</span><span class="lt-slot"></span></li>`).join('')}</ol>
        ${Lt.sign ? `<p class="lt-sign">— ${esc(Lt.sign)}</p>` : ''}
      </div>
      <div class="lt-tray dd-tray" id="ltTray" tabindex="0" aria-label="Fragmentele scrisorii">${order.map(fragHtml).join('')}</div>
    </div>`;
    const tray = $('ltTray');
    const lineOf = fr => fr.closest('.lt-line');
    const toTray = fr => { tray.appendChild(fr); fr.classList.remove('bad', 'ok'); updateCheck(); };
    function updateCheck() { const b = $('probeActions').querySelector('[data-act="check"]'); if (b) b.disabled = play.querySelectorAll('.lt-line .lt-frag').length < n; }
    makeDnD(play, {
      item: '.lt-frag', target: immediate ? '.lt-line' : '.lt-line, .lt-tray', home: '.lt-tray',
      onSelect(fr) { if (L === 0) speak(parts[+fr.dataset.k]); },
      drop(fr, t) {
        if (t.classList.contains('lt-tray')) { toTray(fr); Snd.play('tap'); return; }
        const slot = t.querySelector('.lt-slot');
        if (immediate) {
          if (t.classList.contains('filled')) { Snd.play('bad'); setFeedback('Acest rând este deja completat.', 'bad'); return; }
          if (+fr.dataset.k === +t.dataset.i) {
            slot.appendChild(fr); fr.classList.add('locked', 'ok'); fr.tabIndex = -1; fr.setAttribute('aria-disabled', 'true'); t.classList.add('filled'); t.removeAttribute('tabindex');
            right('Corect!', t);
            if (play.querySelectorAll('.lt-line.filled').length === n) done();
          } else {
            wrong(+t.dataset.i === 0 ? 'Primul rând este salutul: cui îi scrie Morozel?' : +fr.dataset.k === 0 ? 'Acesta este salutul: el se pune pe primul rând.' : 'Fragmentul nu se potrivește aici. Ce s-a întâmplat mai întâi?', t);
          }
          return;
        }
        // modul cu verificare: se așază liber; fragmentul existent se întoarce în grămadă
        if (t.classList.contains('locked-line')) { Snd.play('bad'); setFeedback('Acest rând a fost deja verificat și este corect.', 'bad'); return; }
        const prev = slot.querySelector('.lt-frag'); const from = lineOf(fr);
        if (prev && prev !== fr) { if (from) from.querySelector('.lt-slot').appendChild(prev); else toTray(prev); }
        slot.appendChild(fr); fr.classList.remove('bad'); Snd.play('tap'); updateCheck();
      },
      unplace(fr) { if (!immediate && lineOf(fr) && !fr.classList.contains('locked')) toTray(fr); },
      onEmptyTarget(t) { if (t.classList.contains('lt-line') && !t.classList.contains('filled')) setFeedback('Mai întâi alegeți un fragment, apoi atingeți rândul.'); }
    });
    function check() {
      const lines = [...play.querySelectorAll('.lt-line')]; let bad = 0;
      lines.forEach(li => {
        const fr = li.querySelector('.lt-frag'); if (!fr || fr.classList.contains('locked')) return;
        if (+fr.dataset.k === +li.dataset.i) { fr.classList.add('locked', 'ok'); fr.tabIndex = -1; fr.setAttribute('aria-disabled', 'true'); li.classList.add('locked-line', 'filled'); li.removeAttribute('tabindex'); }
        else { bad++; fr.classList.add('bad'); shake(li); }
      });
      if (!bad) { done(); return; }
      P.mistakes += bad; Snd.play('bad'); mood('m-think');
      setFeedback(`${bad === 1 ? 'Un fragment nu este' : `${bad} fragmente nu sunt`} la locul lor (sunt marcate cu roșu). Rândurile corecte s-au fixat. Mutați fragmentele roșii și verificați din nou.`, 'bad');
      later(() => play.querySelectorAll('.lt-frag.bad').forEach(toTray), 1500);
    }
    function done() {
      $('ltPaper').classList.add('done'); burst($('ltPaper'), 24);
      const c = $('narrChar').querySelector('.char'); c.classList.remove('m-sad'); c.classList.add('m-happy');
      setFeedback('Scrisoarea este întreagă! Morozel nu a vrut să strice Crăciunul: își dorea prieteni.', 'ok');
      actions(roVoice ? [{ id: 'read', label: 'Ascultă scrisoarea', icon: 'speak', fn: () => speak(parts.join(' ') + (Lt.sign ? ` ${Lt.sign}` : '')) }] : []);
      complete();
    }
    const acts = [{ id: 'hint', label: 'Ajutor', icon: 'hint', fn: () => {
      if (P.finished) return;
      const line = [...play.querySelectorAll('.lt-line')].find(li => { const fr = li.querySelector('.lt-frag'); return !fr || +fr.dataset.k !== +li.dataset.i; }); if (!line) return;
      useHint(); const k = line.dataset.i; const fr = play.querySelector(`.lt-frag[data-k="${k}"]`);
      flash(line, 'hint-pulse', 2400); flash(fr, 'hint-pulse', 2400);
      setFeedback(`${C.LETTER_HINTS[L]} Fragmentul pentru rândul ${+k + 1} strălucește.`);
    } }];
    if (!immediate) acts.unshift({ id: 'check', label: 'Verifică scrisoarea', icon: 'check', cls: 'btn-gold', fn: check });
    actions(acts); updateCheck();
  }

  /* ───────── 5. Finalul cinematic ───────── */
  function showFinal() {
    S.finished = true; save();
    $('finalTree').innerHTML = A.tree();
    $('finalElf').innerHTML = A.character('elf', { cls: 'm-cheer' });
    $('finalMoro').innerHTML = A.character('morozel', { cls: 'm-happy' });
    $('flySleigh').innerHTML = A.sleigh();
    document.querySelector('.village-silhouette').innerHTML = A.village();
    $('finalFrags').innerHTML = [0, 1, 2, 3, 4].map(k => `<span class="ff" style="--k:${k}">${A.icon('star')}</span>`).join('') + `<span class="ff-star">${A.star(5)}</span>`;
    const sb = $('starsBg'); sb.innerHTML = ''; for (let i = 0; i < 60; i++) { const s = document.createElement('i'); s.style.cssText = `left:${Math.random() * 100}%;top:${Math.random() * 60}%;animation-delay:${Math.random() * 3}s`; sb.appendChild(s); }
    snow($('snowFinal'), 40);
    const names = S.teams.map(t => t.name);
    const who = names.length > 1 ? `${names.slice(0, -1).join(', ')} și ${names[names.length - 1]} au` : `${names[0]} a`;
    $('finalText').textContent = `${who} trecut prin toate cele cinci probe și ${names.length > 1 ? 'au' : 'a'} adus Steaua de Aur înapoi în vârful Bradului Fermecat. Morozel și-a cerut iertare, iar acum are prieteni noi. Sania Moșului poate porni spre toți copiii!`;
    const total = S.teams.reduce((a, t) => a + t.stars, 0);
    $('finalScores').innerHTML = `<ul>${S.teams.map(t => `<li><b>${esc(t.name)}</b><span>${A.icon('star', 'on')} ${t.stars}</span></li>`).join('')}</ul><p class="fs-total">${C.CLASSES[S.level]} · ${plural(total, 'stea', 'stele')} din 15${S.bonus ? ` · ${plural(S.bonus, 'steluță bonus', 'steluțe bonus')}` : ''}</p>`;
    show('final');
    const night = $('night'); night.classList.remove('play'); void night.offsetWidth; night.classList.add('play');
    Snd.play('fanfare'); later(() => Snd.play('chime'), 2600); later(() => Snd.play('win'), 4200);
  }
  function diploma() {
    const d = $('diploma'), today = new Date().toLocaleDateString('ro-RO', { day: 'numeric', month: 'long', year: 'numeric' });
    const logo = document.querySelector('.logo').src;
    d.innerHTML = `<div class="dp"><img src="${logo}" alt="" class="dp-logo"><p class="dp-k">CRED ÎN EDUCAȚIE</p><h1>Diplomă de Salvatori ai Crăciunului</h1><p>Se acordă echipei${S.teams.length > 1 ? 'lor' : ''}</p><h2>${S.teams.map(t => esc(t.name)).join(' · ')}</h2><p>${C.CLASSES[S.level]} · pentru curajul, atenția și prietenia cu care au rezolvat cele cinci probe și au adus înapoi <b>Steaua de Aur</b>.</p><div class="dp-star">${A.star(5)}</div><p class="dp-sc">${S.teams.map(t => `${esc(t.name)}: ${plural(t.stars, 'stea', 'stele')}`).join(' · ')}</p><p class="dp-date">${today}</p><p class="dp-motto">„Învăț cu sens. Gândesc cu încredere. Cresc prin descoperire.”</p></div>`;
    window.print();
  }
  $('btnDiploma').addEventListener('click', () => safe(diploma));
  $('btnAgain').addEventListener('click', () => { const keep = { level: S.level, teams: S.teams.map(t => ({ name: t.name, stars: 0 })), timer: S.timer, motion: S.motion, sound: S.sound, started: true }; S = { ...fresh(), ...keep }; save(); showHub(); });
  $('btnOtherClass').addEventListener('click', () => showSetup());

  /* ───────── Comenzile din antet ───────── */
  $('btnStart').addEventListener('click', () => { Snd.unlock(); Snd.play('chime'); showSetup(); });
  $('btnResume').addEventListener('click', () => { Snd.unlock(); Snd.play('chime'); if (doneCount() === 5 && S.finished) showFinal(); else showHub(); });
  $('btnHome').addEventListener('click', () => { if (screen !== 'intro') showIntro(); });
  function syncSound() { const b = $('btnSound'); b.setAttribute('aria-pressed', String(S.sound)); b.querySelector('.ic-slot').innerHTML = A.icon(S.sound ? 'sound' : 'mute'); b.querySelector('b').textContent = S.sound ? 'Sunet' : 'Fără sunet'; }
  $('btnSound').addEventListener('click', () => { S.sound = !S.sound; save(); syncSound(); Snd.unlock(); Snd.play('tap'); });
  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
  $('btnFull').addEventListener('click', () => safe(() => {
    if (fsEl()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else { const r = document.documentElement; const req = r.requestFullscreen || r.webkitRequestFullscreen; if (req) { const pr = req.call(r); if (pr && pr.catch) pr.catch(() => toast('Ecranul complet nu este disponibil aici.')); } else toast('Ecranul complet nu este disponibil aici.'); }
  }));
  document.addEventListener('fullscreenchange', () => { const b = $('btnFull'); b.querySelector('.ic-slot').innerHTML = A.icon(fsEl() ? 'unfull' : 'full'); b.querySelector('b').textContent = fsEl() ? 'Ieși din ecran complet' : 'Ecran complet'; });
  $('btnOffline').addEventListener('click', () => $('dlgOffline').showModal());
  $('btnReset').addEventListener('click', () => $('dlgConfirm').showModal());
  $('cfYes').addEventListener('click', () => { $('dlgConfirm').close(); const keep = { sound: S.sound }; S = { ...fresh(), ...keep }; save(); currentProbe = null; showSetup(); toast('Joc nou: alegeți clasa și echipele.'); });
  document.querySelectorAll('dialog').forEach(d => d.addEventListener('click', e => { if (e.target.closest('[data-close]')) d.close(); }));
  document.addEventListener('pointerdown', () => Snd.unlock(), { once: true, capture: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
  window.addEventListener('pagehide', save);

  /* ───────── Pornire ───────── */
  safe(() => {
    const k = $('keyart'); document.documentElement.style.setProperty('--keyart', `url("${k.getAttribute('src')}")`);
    icons(); syncSound(); document.body.classList.toggle('calm', !!S.motion);
    showIntro();
  });
  window.__game = { get S() { return S; }, get P() { return P; }, openProbe, showHub, showFinal };
})();
