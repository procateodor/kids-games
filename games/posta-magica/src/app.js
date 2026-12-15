/* =========================================================
   POȘTA MAGICĂ V2.0 – CRED ÎN EDUCAȚIE
   Module (în ordinea din fișier):
   1. Util          funcții mici, fără efecte secundare
   2. Bank          banca de sarcini V1.0 + verificarea datelor
   3. Store         salvarea locală, migrarea din V1.0, protejarea textelor
   4. Sound         sunete sintetizate (Web Audio), pornesc doar după un gest
   5. Voice         citire cu voce tare (dacă există voce românească)
   6. Ui            mesaje, spiriduș, dialoguri, confirmări, confetti
   7. Main          oficiul poștal: plăcuțe, raftul cu plicuri
   8. Dnd           trage și așază (mouse, touch, tastatură) + alternativa prin atingere
   9. Tasks         interacțiunile: alegere, clasificare, ordonare, redactare
   10. Letter       ghișeul: deschiderea plicului, verificare, indicii, livrare, reflecție
   11. Rewards      timbre și insigne
   12. Report       raportul poștei (vizualizare, tipărire/PDF, descărcare)
   13. Boot         comenzi și pornire
   ========================================================= */
(() => {
  'use strict';

  /* ═════════ 1. Util ═════════ */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const shuffle = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const range = n => Array.from({ length: n }, (_, i) => i);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const ic = name => window.ART.icon(name);
  const plural = (n, one, many) => `${n} ${n === 1 ? one : (n % 100 >= 20 || (n % 100 === 0 && n) ? 'de ' : '') + many}`;
  const today = () => new Date().toLocaleDateString('ro-RO', { day: 'numeric', month: 'long', year: 'numeric' });
  const reduced = () => document.body.classList.contains('reduce-motion') || (matchMedia('(prefers-reduced-motion: reduce)').matches && !document.body.classList.contains('motion-ok'));
  const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
  $$('.ic-slot').forEach(s => { s.innerHTML = ic(s.dataset.icon); });

  /* ═════════ 2. Bank ═════════ */
  const Bank = (() => {
    const data = window.POSTA_BANK;
    const MODE = {
      choice: { label: 'Alege răspunsul', icon: 'hand' },
      classify: { label: 'Clasifică', icon: 'hand' },
      order: { label: 'Ordonează', icon: 'hand' },
      write: { label: 'Redactează', icon: 'pencil' }
    };
    // motivul timbrului pentru fiecare scrisoare (nivel × poziție)
    const MOTIFS = [
      ['scrisoare', 'clopotel', 'sanie', 'inima', 'brad'],
      ['carte', 'fulg', 'stea', 'glob', 'felinar'],
      ['scrisoare', 'om', 'carte', 'clopotel', 'cadou'],
      ['carte', 'inima', 'felinar', 'stea', 'scrisoare'],
      ['sanie', 'carte', 'glob', 'fulg', 'cadou']
    ];
    const MOTIF_NAME = { brad: 'Brăduțul', clopotel: 'Clopoțelul', stea: 'Steaua', fulg: 'Fulgul de nea', cadou: 'Cadoul', glob: 'Globul', sanie: 'Sania', felinar: 'Felinarul', scrisoare: 'Scrisoarea', om: 'Omul de zăpadă', inima: 'Inimioara', carte: 'Cartea' };
    const isPerm = (a, n) => Array.isArray(a) && a.length === n && [...a].sort((x, y) => x - y).every((v, i) => v === i);
    /** Verifică fiecare sarcină; o sarcină cu date lipsă nu se deschide, dar aplicația continuă. */
    function problem(t) {
      if (!t || typeof t !== 'object') return 'sarcină lipsă';
      if (!t.title || !t.question) return 'titlul sau cerința lipsesc';
      switch (t.mode) {
        case 'choice': return Array.isArray(t.options) && t.options.length >= 2 && Number.isInteger(t.answer) && t.answer >= 0 && t.answer < t.options.length ? '' : 'variantele sau răspunsul corect lipsesc';
        case 'classify': return Array.isArray(t.items) && Array.isArray(t.groups) && t.groups.length >= 2 && Array.isArray(t.answers) && t.answers.length === t.items.length && t.answers.every(g => Number.isInteger(g) && g >= 0 && g < t.groups.length) ? '' : 'grupele sau răspunsurile nu se potrivesc';
        case 'order': return Array.isArray(t.items) && t.items.length >= 2 && isPerm(t.answer, t.items.length) ? '' : 'ordinea corectă nu este completă';
        case 'write': return '';
        default: return `tip necunoscut: ${t.mode}`;
      }
    }
    const ok = Array.isArray(data) && data.length > 0;
    const levels = ok ? data.map((L, li) => ({ ...L, tasks: (L.tasks || []).map((t, ti) => ({ ...t, li, ti, invalid: problem(t), motif: (MOTIFS[li] || [])[ti] || 'scrisoare' })) })) : [];
    return { ok, levels, MODE, MOTIF_NAME, level: i => levels[i], task: (l, i) => levels[l] && levels[l].tasks[i] };
  })();

  /* ═════════ 3. Store ═════════ */
  const Store = (() => {
    const KEY = 'cred-posta-magica-v2', V1_KEY = 'cred-postamagica-v02';
    const fresh = () => ({ v: 2, name: '', level: 0, introDone: false, sound: true, reduce: null, levels: {}, stamps: {}, badges: {}, notes: {}, reflections: 0 });
    let s;
    try { s = JSON.parse(localStorage.getItem(KEY)); } catch { s = null; }
    if (!s || s.v !== 2) {
      s = fresh();
      // preia progresul salvat de V1.0 pe același dispozitiv (scrisori livrate și texte)
      try {
        const old = JSON.parse(localStorage.getItem(V1_KEY) || 'null');
        if (old) {
          s.name = old.student || '';
          Object.entries(old.progress || {}).forEach(([l, list]) => (list || []).forEach(i => { const r = rec(+l, +i, s); r.status = 'done'; r.migrated = true; }));
          Object.entries(old.responses || {}).forEach(([k, txt]) => { const [l, i] = k.split('-').map(Number); const r = rec(l, i, s); r.answer = txt; if (Bank.task(l, i)?.mode === 'write') r.draft.text = txt; });
          s.introDone = !!s.name;
        }
      } catch { /* date vechi deteriorate: pornim curat */ }
    }
    function rec(l, i, st = s) {
      const L = (st.levels[l] = st.levels[l] || { order: null, tasks: {} });
      return (L.tasks[i] = L.tasks[i] || { status: 'new', attempts: 0, wrong: 0, hints: 0, support: false, draft: {}, reflection: {} });
    }
    function levelState(l) { return (s.levels[l] = s.levels[l] || { order: null, tasks: {} }); }
    const write = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; } };
    const later = debounce(write, 250);
    addEventListener('pagehide', write);
    document.addEventListener('visibilitychange', () => { if (document.hidden) write(); });
    return { get: () => s, rec, levelState, save: later, saveNow: write, fresh };
  })();
  const S = Store.get();

  /* ═════════ 4. Sound ═════════ */
  const Sound = (() => {
    let ctx = null, out = null, noise = null;
    const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
    function ensure() {
      if (!S.sound) return null;
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
        ctx = new AC(); out = ctx.createGain(); out.gain.value = 0.8;
        const comp = ctx.createDynamicsCompressor(); out.connect(comp); comp.connect(ctx.destination);
        noise = ctx.createBuffer(1, ctx.sampleRate * 0.6, ctx.sampleRate);
        const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    }
    function tone(f, t, dur, type = 'sine', vol = 0.12) {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05); return o;
    }
    function hiss(t, dur, f1, f2, vol = 0.12, q = 1.2) {
      const src = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
      src.buffer = noise; bp.type = 'bandpass'; bp.Q.value = q; bp.frequency.setValueAtTime(f1, t); bp.frequency.exponentialRampToValueAtTime(f2, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(bp); bp.connect(g); g.connect(out); src.start(t); src.stop(t + dur + 0.05);
    }
    const FX = {
      tap: t => tone(1100, t, 0.05, 'triangle', 0.05),
      place: t => { tone(520, t, 0.07, 'sine', 0.12); tone(780, t + 0.03, 0.06, 'triangle', 0.05); },
      open: t => { hiss(t, 0.32, 900, 3200, 0.16, 0.8); hiss(t + 0.18, 0.25, 2400, 900, 0.1, 0.8); tone(mtof(88), t + 0.35, 0.5, 'sine', 0.05); },
      stamp: t => { const o = tone(140, t, 0.22, 'sine', 0.35); o.frequency.exponentialRampToValueAtTime(48, t + 0.2); hiss(t, 0.08, 1800, 600, 0.25, 0.6); },
      deliver: t => { [84, 88, 91, 96].forEach((m, i) => tone(mtof(m), t + i * 0.07, 0.6, 'sine', 0.07)); for (let i = 0; i < 6; i++) hiss(t + 0.05 + i * 0.09, 0.08, 6000, 7000, 0.05, 4); },
      success: t => { [72, 76, 79, 84].forEach((m, i) => { tone(mtof(m), t + i * 0.09, 0.7, 'sine', 0.1); tone(mtof(m) * 2, t + i * 0.09, 0.3, 'sine', 0.03); }); },
      elf: t => { tone(mtof(84), t, 0.09, 'triangle', 0.07); tone(mtof(91), t + 0.1, 0.12, 'triangle', 0.07); },
      try: t => { tone(mtof(67), t, 0.18, 'triangle', 0.07); tone(mtof(64), t + 0.14, 0.26, 'triangle', 0.07); },
      fanfare: t => { [60, 64, 67, 72, 76, 79, 84].forEach((m, i) => tone(mtof(m), t + i * 0.08, 0.9, 'sine', 0.07)); [72, 76, 79].forEach(m => tone(mtof(m), t + 0.7, 1.6, 'sine', 0.07)); }
    };
    return { play(n) { if (!ensure()) return; try { FX[n](ctx.currentTime); } catch { /* fără sunet */ } }, unlock: ensure };
  })();

  /* ═════════ 5. Voice ═════════ */
  const Voice = (() => {
    const synth = window.speechSynthesis; let voice = null;
    const find = () => { if (synth) voice = synth.getVoices().find(v => /^ro(-|_|$)/i.test(v.lang)) || null; };
    if (synth) { find(); synth.addEventListener?.('voiceschanged', find); }
    return {
      usable: () => !!synth && (synth.getVoices().length === 0 || !!voice),
      speak(text, btn) {
        if (!synth) return;
        if (synth.speaking) { synth.cancel(); btn?.classList.remove('speaking'); return; }
        const u = new SpeechSynthesisUtterance(text); u.lang = 'ro-RO'; if (voice) u.voice = voice; u.rate = 0.9;
        btn?.classList.add('speaking'); u.onend = u.onerror = () => btn?.classList.remove('speaking'); synth.speak(u);
      },
      stop() { if (synth) synth.cancel(); $$('.speaking').forEach(b => b.classList.remove('speaking')); }
    };
  })();

  /* ═════════ 6. Ui ═════════ */
  const Ui = (() => {
    let toastT;
    function toast(msg, ms = 2800) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), ms); }
    function mood(svg, m, ms) {
      if (!svg) return;
      svg.classList.remove('m-idle', 'm-happy', 'm-think', 'm-cheer', 'm-wow', 'm-kind');
      svg.classList.add('m-' + m);
      clearTimeout(svg._t); if (ms) svg._t = setTimeout(() => mood(svg, 'idle'), ms);
    }
    let mainT;
    function sayMain(text, m = 'happy', ms = 4200) {
      const b = $('#elfSayMain'); b.textContent = text; b.classList.add('show');
      mood($('#elfSpot .elf'), m, 2400);
      clearTimeout(mainT); mainT = setTimeout(() => b.classList.remove('show'), ms);
    }
    function sayDesk(text, m, ms = 2600) {
      const b = $('#elfSay'); b.textContent = text; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
      if (m) mood($('#deskElf .elf'), m, ms);
    }
    function confetti(n = 60) {
      if (reduced()) return;
      const host = document.querySelector('dialog[open]') || document.body, col = ['#bd2530', '#e8ad35', '#10264c', '#fff8e9', '#2f8f5c'];
      for (let i = 0; i < n; i++) {
        const c = el('i', 'confetti'); c.style.left = Math.random() * 100 + 'vw'; c.style.background = col[i % col.length];
        c.style.setProperty('--t', 1.5 + Math.random() * 1.5 + 's'); c.style.setProperty('--dx', (Math.random() * 2 - 1) * 110 + 'px');
        c.style.setProperty('--r', (Math.random() * 2 - 1) * 900 + 'deg'); c.style.animationDelay = Math.random() * 0.3 + 's';
        host.appendChild(c); setTimeout(() => c.remove(), 3500);
      }
    }
    /** Dialog de confirmare cu butoane personalizate; întoarce valoarea butonului ales (sau ''). */
    function confirm(title, text, buttons) {
      return new Promise(resolve => {
        const d = $('#dlgConfirm');
        $('#confirmTitle').textContent = title; $('#confirmText').innerHTML = text;
        const box = $('#confirmActions'); box.innerHTML = '';
        buttons.forEach(([value, label, cls]) => { const b = el('button', `btn ${cls || 'btn-ghost'}`, esc(label)); b.value = value; box.appendChild(b); });
        d.returnValue = '';
        d.addEventListener('close', () => resolve(d.returnValue || ''), { once: true });
        d.showModal();
      });
    }
    return { toast, mood, sayMain, sayDesk, confetti, confirm };
  })();

  /* ═════════ 7. Main – oficiul poștal ═════════ */
  const Main = (() => {
    $('#sceneArt').innerHTML = window.ART.scene();
    $('#sceneArt').appendChild($('#elfSpot')); // spiridușul stă în ilustrație, pe orice ecran
    $('#elfSpot').innerHTML = window.ART.elf();
    $('#deskElf').innerHTML = window.ART.elf();
    $('#introElf').innerHTML = window.ART.elf({ cls: 'm-wow' });
    const tilts = [-3, 2, -1.5, 2.5, -2];
    function order(l) {
      const L = Store.levelState(l), n = Bank.level(l).tasks.length;
      if (!Array.isArray(L.order) || L.order.length !== n || !L.order.every(i => i >= 0 && i < n)) L.order = range(n);
      return L.order;
    }
    const done = l => Bank.level(l).tasks.filter((_, i) => Store.rec(l, i).status === 'done').length;
    function render() {
      const l = S.level, lvl = Bank.level(l);
      $('#levelSelect').value = String(l);
      $('#studentName').value !== S.name && ($('#studentName').value = S.name);
      $('#hudName').textContent = S.name || 'Ajutorul spiridușului';
      $('#hudLevel').textContent = lvl.name;
      $('#levelSubtitle').textContent = lvl.subtitle || '';
      const n = done(l), total = lvl.tasks.length;
      $('#progressText').textContent = `${n} / ${total}`;
      $('#hudProgress').setAttribute('aria-label', `Scrisori livrate: ${n} din ${total}`);
      $('#stampSlots').innerHTML = lvl.tasks.map((t, i) => {
        const got = Store.rec(l, i).status === 'done';
        return `<i class="${got ? 'got' : ''}" title="${got ? Bank.MOTIF_NAME[t.motif] : 'timbru încă neprimit'}">${got ? window.ART.stamp(t.motif, l, '') : ''}</i>`;
      }).join('');
      const rack = $('#rack'); rack.innerHTML = '';
      order(l).forEach((i, pos) => {
        const t = lvl.tasks[i], r = Store.rec(l, i), st = t.invalid ? 'invalid' : r.status;
        const label = { new: 'Nedeschisă', progress: 'În lucru', done: 'Livrată', invalid: 'Indisponibilă' }[st];
        const b = el('button', `env-btn ${st}`);
        b.type = 'button'; b.dataset.i = i;
        b.setAttribute('aria-label', `Scrisoarea ${pos + 1}: ${t.title}. ${Bank.MODE[t.mode]?.label || ''}. ${label}.`);
        b.innerHTML = `<span class="env-3d" style="--tilt:${tilts[pos % 5]}deg">${window.ART.envelope(i, { motif: t.motif, opened: st === 'done' })}${st === 'done' ? `<span class="done-mark">${window.ART.postmark()}</span>` : ''}</span>
          <span class="env-name">${esc(t.title)}</span>
          <span class="env-state">${st === 'done' ? ic('check') : st === 'progress' ? ic('pencil') : ic('mail')} ${label}</span>`;
        rack.appendChild(b);
      });
    }
    // un singur ascultător pentru tot raftul
    $('#rack').addEventListener('click', e => { const b = e.target.closest('.env-btn'); if (b) Letter.open(+b.dataset.i, b); });
    const TIPS = ['Alege un plic de pe tejghea și hai să-l deschidem!', 'Cartonașele se pot trage sau atinge: întâi cartonașul, apoi locul.', 'Indiciile vin pas cu pas. Încearcă întâi singur(ă)!', 'Poți schimba răspunsul oricând, înainte să apeși „Verifică”.', 'Fiecare scrisoare livrată îți aduce un timbru în album.'];
    let tipI = 0;
    $('#elfSpot').addEventListener('click', () => {
      Sound.play('elf');
      const l = S.level, left = Bank.level(l).tasks.length - done(l);
      Ui.sayMain(left === 0 ? 'Toate scrisorile acestui nivel au fost livrate. Bravo! Poți alege alt nivel.' : tipI % 2 ? `Mai ${left === 1 ? 'este o scrisoare' : `sunt ${left} scrisori`} de livrat.` : TIPS[(tipI >> 1) % TIPS.length], 'happy');
      tipI++;
    });
    return { render, order, done };
  })();

  /* ═════════ 8. Dnd – trage și așază ═════════
     Pointer Events: merge cu mouse, deget, creion (și pe tabla interactivă).
     Alternativă fără tragere: atingi cartonașul, apoi locul. Tastatură: Enter pe cartonaș, apoi Enter pe loc. */
  function Dnd(root, onDrop) {
    let drag = null, sel = null, quiet = false;
    const host = () => root.closest('dialog') || document.body;
    const targetAt = (x, y) => { const t = document.elementFromPoint(x, y)?.closest('.dd-target'); return t && root.contains(t) ? t : null; };
    const unsel = () => { if (sel) { sel.classList.remove('sel'); sel.setAttribute('aria-pressed', 'false'); } sel = null; };
    root.addEventListener('pointerdown', e => {
      const it = e.target.closest('.dd-item');
      if (!it || !root.contains(it) || it.classList.contains('locked') || e.button > 0) return;
      drag = { it, x: e.clientX, y: e.clientY, ghost: null, over: null };
      try { it.setPointerCapture(e.pointerId); } catch { /* ignoră */ }
    });
    root.addEventListener('pointermove', e => {
      if (!drag) return;
      if (!drag.ghost) {
        if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) return;
        const r = drag.it.getBoundingClientRect();
        drag.ghost = drag.it.cloneNode(true); drag.ghost.classList.add('dd-ghost'); drag.ghost.classList.remove('sel');
        drag.ghost.style.width = r.width + 'px';
        host().appendChild(drag.ghost); drag.it.classList.add('dragging'); unsel();
      }
      drag.ghost.style.left = e.clientX + 'px'; drag.ghost.style.top = e.clientY + 'px';
      const t = targetAt(e.clientX, e.clientY);
      if (t !== drag.over) { drag.over?.classList.remove('over'); t?.classList.add('over'); drag.over = t; }
    });
    const end = e => {
      if (!drag) return;
      const d = drag; drag = null;
      if (!d.ghost) return;
      d.ghost.remove(); d.it.classList.remove('dragging'); d.over?.classList.remove('over');
      quiet = true; setTimeout(() => { quiet = false; }, 60);
      const t = e.type === 'pointerup' ? targetAt(e.clientX, e.clientY) : null;
      if (t) onDrop(d.it, t);
    };
    root.addEventListener('pointerup', end); root.addEventListener('pointercancel', end);
    root.addEventListener('click', e => {
      if (quiet) return;
      const it = e.target.closest('.dd-item'), t = e.target.closest('.dd-target');
      const usable = it && root.contains(it) && !it.classList.contains('locked');
      if (sel && t && root.contains(t) && it !== sel && !(usable && t.classList.contains('tray'))) { const s = sel; unsel(); onDrop(s, t); return; }
      if (usable) {
        if (sel === it) { unsel(); return; }
        unsel(); sel = it; it.classList.add('sel'); it.setAttribute('aria-pressed', 'true'); Sound.play('tap');
        Ui.sayDesk('Acum atinge locul în care vrei să-l așezi.', 'think', 1600);
      }
    });
    root.addEventListener('keydown', e => {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.classList?.contains('dd-target') && root.contains(e.target)) {
        e.preventDefault(); if (sel) { const s = sel; unsel(); onDrop(s, e.target); }
      }
    });
  }

  /* ═════════ 9. Tasks – interacțiunile ═════════
     Fiecare tip primește (sarcina, înregistrarea salvată, containerul) și întoarce:
     check() → { state: 'incomplete' | 'ok' | 'try', msg, summary }
     hint2() → indiciu țintit, calculat din alegerile copilului
     solution() → arată rezolvarea (doar la cerere, după două verificări)
     clear() → readuce cartonașele pe masă */
  const Tasks = {};
  const pictoOf = w => (window.ART.hasPicto(w) ? window.ART.picto(w) : '');
  const card = (key, text, extra = '') => `<button type="button" class="dd-item" data-k="${key}" aria-pressed="false">${pictoOf(text)}<span class="t">${esc(text)}</span><span class="st"></span>${extra}</button>`;
  const markItem = (node, right) => {
    node.classList.toggle('is-right', right); node.classList.toggle('is-wrong', !right);
    node.querySelector('.st').innerHTML = right ? `${ic('check')} potrivit` : `${ic('undo')} mai gândește-te`;
  };
  const unmark = node => { node.classList.remove('is-right', 'is-wrong'); };

  Tasks.choice = (t, r, box, done) => {
    const d = r.draft;
    if (!Array.isArray(d.optionOrder) || d.optionOrder.length !== t.options.length) d.optionOrder = shuffle(range(t.options.length));
    d.tried = d.tried || [];
    box.innerHTML = `<div class="choices" role="group" aria-label="Variante de răspuns">${d.optionOrder.map((oi, k) => `
      <button type="button" class="choice" data-o="${oi}" aria-pressed="false"><span class="key">${String.fromCharCode(65 + k)}</span>${pictoOf(t.options[oi])}<span>${esc(t.options[oi])}</span><span class="mark"></span></button>`).join('')}</div>`;
    const btn = oi => $(`.choice[data-o="${oi}"]`, box);
    const paint = () => {
      $$('.choice', box).forEach(b => {
        const oi = +b.dataset.o, tried = d.tried.includes(oi);
        b.setAttribute('aria-pressed', String(d.sel === oi));
        b.classList.toggle('is-tried', tried); b.disabled = tried || done;
        b.querySelector('.mark').innerHTML = tried ? `${ic('undo')} nu se potrivește` : '';
      });
    };
    box.addEventListener('click', e => {
      const b = e.target.closest('.choice'); if (!b || b.disabled) return;
      d.sel = +b.dataset.o; paint(); Sound.play('tap'); Letter.touched();
    });
    const showRight = () => { const b = btn(t.answer); b.classList.add('is-right'); b.querySelector('.mark').innerHTML = `${ic('check')} răspunsul potrivit`; };
    paint();
    if (done) { d.sel = t.answer; paint(); showRight(); }
    return {
      check() {
        if (d.sel == null) return { state: 'incomplete', msg: 'Alege mai întâi o variantă. O poți schimba înainte de verificare.' };
        if (d.sel === t.answer) { showRight(); $$('.choice', box).forEach(b => { b.disabled = true; }); return { state: 'ok', summary: t.options[t.answer] }; }
        const chosen = t.options[d.sel];
        d.tried.push(d.sel); d.sel = null; paint();
        return { state: 'try', msg: `Ai ales „${chosen}”. Această variantă nu răspunde la cerință.` };
      },
      hint2() {
        const left = d.optionOrder.filter(oi => oi !== t.answer && !d.tried.includes(oi));
        if (left.length) { d.tried.push(left[0]); if (d.sel === left[0]) d.sel = null; paint(); return `Am pus deoparte o variantă care nu se potrivește: „${t.options[left[0]]}”. Alege dintre cele rămase.`; }
        return 'A rămas o singură variantă potrivită. Recitește cerința și verifică dacă răspunde la ea.';
      },
      solution() { btn(t.answer).focus(); btn(t.answer).classList.add('is-right'); btn(t.answer).querySelector('.mark').innerHTML = `${ic('hand')} alege această variantă`; return t.explain; },
      clear() { d.sel = null; paint(); },
      summary: () => (d.sel != null ? t.options[d.sel] : '')
    };
  };

  Tasks.classify = (t, r, box, done) => {
    const d = r.draft, n = t.items.length;
    if (!Array.isArray(d.tray) || d.tray.length !== n) d.tray = shuffle(range(n));
    d.place = d.place && typeof d.place === 'object' ? d.place : {};
    if (done) t.items.forEach((_, i) => { d.place[i] = t.answers[i]; });
    box.innerHTML = `<p class="manip-help">${ic('hand')} Trage fiecare cartonaș în sacul potrivit sau atinge cartonașul, apoi sacul.</p>
      <div class="groups">${t.groups.map((g, gi) => `<div class="group"><h4>${ic('mail')} ${esc(g)}</h4><div class="g-items dd-target" data-g="${gi}" tabindex="0" role="button" aria-label="Sacul „${esc(g)}”"></div></div>`).join('')}</div>
      <div class="tray dd-target" data-g="-1" tabindex="0" role="button" aria-label="Masa cu cartonașe"><span class="tray-label">Cartonașe de sortat</span></div>`;
    const tray = $('.tray', box), zone = g => (g < 0 ? tray : $(`.g-items[data-g="${g}"]`, box));
    d.tray.forEach(i => { const html = card(i, t.items[i]); const tmp = el('div', '', html).firstElementChild; zone(d.place[i] ?? -1).appendChild(tmp); });
    const node = i => $(`.dd-item[data-k="${i}"]`, box);
    if (done) { $$('.dd-item', box).forEach(x => { x.classList.add('locked'); markItem(x, true); }); }
    Dnd(box, (item, target) => {
      if (done) return;
      const i = +item.dataset.k, g = +target.closest('[data-g]').dataset.g;
      if (g < 0) delete d.place[i]; else d.place[i] = g;
      zone(g).appendChild(item); unmark(item); Sound.play('place'); Letter.touched();
    });
    const placed = () => range(n).filter(i => d.place[i] != null);
    return {
      check() {
        const left = n - placed().length;
        if (left) return { state: 'incomplete', msg: `Mai ai ${plural(left, 'cartonaș', 'cartonașe')} pe masă. Așază-le pe toate, apoi verifică.` };
        let good = 0; range(n).forEach(i => { const ok = d.place[i] === t.answers[i]; markItem(node(i), ok); if (ok) good++; });
        if (good === n) { $$('.dd-item', box).forEach(x => x.classList.add('locked')); return { state: 'ok', summary: t.items.map((x, i) => `${x}: ${t.groups[d.place[i]]}`).join('; ') }; }
        return { state: 'try', msg: `Ai așezat potrivit ${good} din ${n} cartonașe. Uită-te din nou la cele marcate „mai gândește-te” și compară-le cu titlul fiecărui sac.` };
      },
      hint2() {
        const wrong = placed().filter(i => d.place[i] !== t.answers[i]);
        if (wrong.length) { const i = wrong[0]; node(i).focus(); return `Uită-te la cartonașul „${t.items[i]}”. Se potrivește cu „${t.groups[d.place[i]]}”? Rostește-l și compară-l cu titlul sacului.`; }
        const free = range(n).find(i => d.place[i] == null);
        return free != null ? `Începe cu „${t.items[free]}”: în care sac se potrivește? Gândește-te la titlul fiecărui sac.` : 'Recitește titlurile sacilor înainte de verificare.';
      },
      solution() { range(n).forEach(i => { d.place[i] = t.answers[i]; zone(t.answers[i]).appendChild(node(i)); unmark(node(i)); }); return t.explain; },
      clear() { d.place = {}; d.tray.forEach(i => { tray.appendChild(node(i)); unmark(node(i)); }); },
      summary: () => placed().map(i => `${t.items[i]}: ${t.groups[d.place[i]]}`).join('; ')
    };
  };

  Tasks.order = (t, r, box, done) => {
    const d = r.draft, n = t.items.length;
    if (!Array.isArray(d.tray) || d.tray.length !== n) {
      d.tray = shuffle(range(n));
      if (n > 1) while (d.tray.every((v, k) => v === t.answer[k])) d.tray = shuffle(range(n)); // nu pornim din ordinea corectă
    }
    if (!Array.isArray(d.slots) || d.slots.length !== n) d.slots = Array(n).fill(null);
    if (done) d.slots = [...t.answer];
    box.innerHTML = `<p class="manip-help">${ic('hand')} Trage cartonașele pe locurile numerotate sau atinge un cartonaș, apoi locul.</p>
      <div class="timeline">${range(n).map(p => `<div class="slot"><span class="n" aria-hidden="true">${p + 1}</span><div class="slot-in dd-target" data-s="${p}" data-empty="Locul ${p + 1}" tabindex="0" role="button" aria-label="Locul ${p + 1}"></div></div>`).join('')}</div>
      <div class="tray dd-target" data-s="-1" tabindex="0" role="button" aria-label="Masa cu cartonașe"><span class="tray-label">Cartonașe de ordonat</span></div>`;
    const tray = $('.tray', box), slotEl = p => $(`.slot-in[data-s="${p}"]`, box), node = i => $(`.dd-item[data-k="${i}"]`, box);
    d.tray.forEach(i => { const at = d.slots.indexOf(i); (at >= 0 ? slotEl(at) : tray).appendChild(el('div', '', card(i, t.items[i])).firstElementChild); });
    if (done) $$('.dd-item', box).forEach(x => { x.classList.add('locked'); markItem(x, true); });
    Dnd(box, (item, target) => {
      if (done) return;
      const i = +item.dataset.k, from = d.slots.indexOf(i), p = +target.closest('[data-s]').dataset.s;
      if (p < 0) { if (from >= 0) d.slots[from] = null; tray.appendChild(item); }
      else {
        const other = d.slots[p];
        if (other != null && other !== i) { // schimbă locurile între ele
          if (from >= 0) { d.slots[from] = other; slotEl(from).appendChild(node(other)); } else tray.appendChild(node(other));
          unmark(node(other));
        } else if (from >= 0) d.slots[from] = null;
        d.slots[p] = i; slotEl(p).appendChild(item);
      }
      unmark(item); Sound.play('place'); Letter.touched();
    });
    return {
      check() {
        const empty = d.slots.filter(x => x == null).length;
        if (empty) return { state: 'incomplete', msg: `Mai ${empty === 1 ? 'este un loc gol' : `sunt ${empty} locuri goale`}. Așază toate cartonașele, apoi verifică.` };
        let good = 0; d.slots.forEach((i, p) => { const ok = i === t.answer[p]; markItem(node(i), ok); if (ok) good++; });
        if (good === n) { $$('.dd-item', box).forEach(x => x.classList.add('locked')); return { state: 'ok', summary: d.slots.map(i => t.items[i]).join(' → ') }; }
        return { state: 'try', msg: `${good} din ${n} cartonașe sunt la locul potrivit. Mută-le pe cele marcate „mai gândește-te”.` };
      },
      hint2() {
        const p = d.slots.findIndex((i, k) => i !== t.answer[k]);
        if (p < 0) return 'Totul pare așezat. Citește încă o dată, de la primul la ultimul loc.';
        return p === 0 ? 'Gândește-te: ce se întâmplă primul? Ce trebuie să fie înaintea tuturor celorlalte?' : `Primele ${p === 1 ? 'locul este bun' : `${p} locuri sunt bune`}. Gândește-te ce trebuie să urmeze pe locul ${p + 1}.`;
      },
      solution() { d.slots = [...t.answer]; d.slots.forEach((i, p) => { slotEl(p).appendChild(node(i)); unmark(node(i)); }); return t.explain; },
      clear() { d.slots = Array(n).fill(null); d.tray.forEach(i => { tray.appendChild(node(i)); unmark(node(i)); }); },
      summary: () => d.slots.map(i => (i == null ? '…' : t.items[i])).join(' → ')
    };
  };

  Tasks.write = (t, r, box, done, level) => {
    const d = r.draft, min = t.minLength || 1, crit = Array.isArray(t.criteria) ? t.criteria : [];
    d.text = typeof d.text === 'string' ? d.text : (r.answer || '');
    d.crit = Array.isArray(d.crit) && d.crit.length === crit.length ? d.crit : crit.map(() => false);
    const dict = level === 0; // la clasa pregătitoare, urarea se poate dicta adultului
    box.innerHTML = `<div class="write-wrap">
      ${dict ? `<p class="dictate">${ic('speak')} Copilul spune urarea cu voce tare; adultul o poate scrie aici.</p>` : ''}
      <textarea class="writebox" id="writeBox" aria-label="Mesajul tău" placeholder="${esc(t.placeholder || 'Scrie aici…')}" ${done ? 'disabled' : ''}>${esc(d.text)}</textarea>
      <div class="meter"><span id="meterTxt"></span><span class="bar"><i id="meterBar"></i></span><span class="saved-note" id="savedNote"></span></div>
      ${crit.length ? `<div class="checklist"><strong>Verific singur(ă) înainte de livrare:</strong>${crit.map((c, k) => `<label><input type="checkbox" data-c="${k}" ${d.crit[k] ? 'checked' : ''} ${done ? 'disabled' : ''}> ${esc(c)}</label>`).join('')}</div>` : ''}
    </div>`;
    const ta = $('#writeBox', box);
    const meter = () => { const len = ta.value.trim().length; $('#meterTxt', box).textContent = `${len} / ${min} caractere`; $('#meterBar', box).style.width = Math.min(100, (len / min) * 100) + '%'; };
    meter();
    ta.addEventListener('input', () => { d.text = ta.value; r.answer = ta.value; meter(); Letter.touched(); $('#savedNote', box).textContent = 'salvat automat ✓'; });
    box.addEventListener('change', e => { const c = e.target.closest('[data-c]'); if (c) { d.crit[+c.dataset.c] = c.checked; Letter.touched(); Sound.play('tap'); } });
    return {
      check() {
        const v = ta.value.trim();
        if (v.length < min) return { state: 'incomplete', msg: dict ? 'Spune urarea cu voce tare; adultul o scrie aici, apoi o livrăm.' : `Mesajul are ${v.length} caractere. Mai dezvoltă-l puțin: cel puțin ${min}.` };
        if (crit.length && !d.crit.some(Boolean)) return { state: 'incomplete', msg: 'Recitește mesajul și folosește lista „Verific singur(ă)”: bifează ce ai verificat.' };
        ta.disabled = true; $$('[data-c]', box).forEach(c => { c.disabled = true; });
        return { state: 'ok', open: true, summary: v };
      },
      hint2() {
        const k = d.crit.findIndex(x => !x);
        if (crit.length && k >= 0) return `Recitește textul și verifică: „${crit[k]}”`;
        return t.explain || t.hint;
      },
      solution: null,
      clear: null,
      summary: () => ta.value.trim()
    };
  };

  /* ═════════ 10. Letter – ghișeul ═════════ */
  const Letter = (() => {
    const dlg = $('#dlgLetter');
    let cur = null; // { l, i, t, r, api, justDone }
    const touch = debounce(() => Store.save(), 300);
    function touched() { if (!cur) return; if (cur.r.status === 'new') cur.r.status = 'progress'; touch(); }

    function flyOpen(fromBtn, i) {
      return new Promise(resolve => {
        if (reduced() || !fromBtn) return resolve();
        const src = fromBtn.querySelector('.env-3d') || fromBtn, r = src.getBoundingClientRect();
        const colors = [['#fbeed2', '#f0d9a8'], ['#fbe3df', '#f2c3bd'], ['#e6eefc', '#c9d8f2'], ['#efe7fb', '#d9c9f1'], ['#e6f3e6', '#c8e3c8']][i % 5];
        const fly = el('div', 'fly', '<div class="f-back"></div><div class="f-sheet"></div><div class="f-front"></div><div class="f-flap"></div><div class="f-seal"></div>');
        fly.style.width = r.width + 'px'; fly.style.height = r.width * 0.68 + 'px';
        fly.style.setProperty('--envb', colors[0]); fly.style.setProperty('--envf', colors[1]);
        fly.style.transform = `translate(${r.left}px,${r.top}px)`;
        $('#flyLayer').appendChild(fly); fromBtn.classList.add('flying');
        const s = Math.min(2.6, (innerWidth * 0.5) / r.width), w = r.width * s, h = r.width * 0.68 * s;
        requestAnimationFrame(() => requestAnimationFrame(() => { fly.style.transform = `translate(${(innerWidth - w) / 2}px,${(innerHeight - h) / 2}px) scale(${s})`; }));
        setTimeout(() => fly.classList.add('open'), 470);
        setTimeout(() => fly.classList.add('rise'), 800);
        setTimeout(() => { resolve(); fly.classList.add('fade'); fromBtn.classList.remove('flying'); setTimeout(() => fly.remove(), 300); }, 1180);
      });
    }

    async function open(i, fromBtn) {
      const l = S.level, t = Bank.task(l, i);
      if (!t) return;
      if (t.invalid) { Ui.toast(`Această scrisoare nu poate fi deschisă: ${t.invalid}. Anunță cadrul didactic.`); return; }
      Sound.unlock(); Sound.play('open');
      Ui.mood($('#elfSpot .elf'), 'wow', 1200);
      await flyOpen(fromBtn, i);
      show(l, i);
    }

    function show(l, i) {
      const t = Bank.task(l, i), r = Store.rec(l, i), done = r.status === 'done';
      cur = { l, i, t, r, api: null, justDone: false };
      $('#letterKicker').innerHTML = `${window.ART.motif(t.motif)} Scrisoarea ${Main.order(l).indexOf(i) + 1} · ${esc(t.tag || '')}`;
      $('#letterType').innerHTML = `${ic(Bank.MODE[t.mode].icon)} ${Bank.MODE[t.mode].label}`;
      $('#letterTitle').textContent = t.title;
      $('#letterFocus').textContent = `Exersăm: ${t.focus || ''}`;
      $('#letterQuestion').textContent = t.question;
      $('#strategyText').textContent = t.montessori || '';
      $('#strategy').hidden = !t.montessori;
      $('#btnSpeak').hidden = !Voice.usable();
      const work = $('#work'); const fresh = work.cloneNode(false); work.replaceWith(fresh); // scapă de ascultătorii vechi
      cur.api = Tasks[t.mode](t, r, fresh, done, l);
      $('#hintBox').hidden = true; $('#hintBox').innerHTML = '';
      const fb = $('#feedback'); fb.className = 'feedback'; fb.innerHTML = '';
      $('#postmark').innerHTML = window.ART.postmark(); $('#postmark').classList.toggle('show', done);
      $('#reward').hidden = true;
      $('#btnClear').hidden = done || !cur.api.clear;
      $('#btnHint').hidden = done; $('#btnCheck').hidden = done; $('#btnNext').hidden = !done;
      $('#btnCheck').innerHTML = `${ic(t.mode === 'write' ? 'send' : 'check')} ${t.mode === 'write' ? 'Livrează scrisoarea' : 'Verifică'}`;
      if (done) {
        fb.className = 'feedback ok';
        fb.innerHTML = `${ic('check')} Scrisoare livrată${r.migrated ? ' (din versiunea anterioară)' : ''}.<small>${esc(t.explain || '')}</small>`;
        renderReflect();
      } else $('#reflect').hidden = true;
      dlg.showModal();
      Ui.mood($('#deskElf .elf'), done ? 'happy' : 'wow', 1400);
      Ui.sayDesk(done ? 'Această scrisoare a fost deja livrată. Poți să o recitești.' : pick(['Ce scrisoare frumoasă! Citește cerința cu atenție.', 'Hai să vedem ce ne cere scrisoarea!', 'Am deschis plicul. Ești gata?']));
      const first = $('.choice:not(:disabled), .dd-item:not(.locked), textarea:not(:disabled)', $('#work'));
      setTimeout(() => (first || $('#btnBack')).focus({ preventScroll: true }), 50);
    }

    function feedback(kind, html) { const fb = $('#feedback'); fb.className = 'feedback ' + kind; fb.innerHTML = html; }
    function hint(step) {
      const { t, r, api } = cur;
      const box = $('#hintBox'); box.hidden = false;
      let html = '';
      if (step <= 1) html = `<b>Indiciul 1:</b> ${esc(t.hint || 'Recitește cerința cu atenție.')}`;
      else if (step === 2) html = `<b>Indiciul 2:</b> ${esc(api.hint2())}`;
      else if (t.mode === 'write') html = `<b>Gând de ajutor:</b> ${esc(t.explain || t.hint)}`;
      else if (r.wrong >= 2) html = `<b>Indiciul 3:</b> Dacă vrei, îți arăt rezolvarea explicată. Apoi verifici tu.<br><button type="button" class="btn btn-navy btn-sm" id="btnSolution">${ic('hand')} Arată-mi rezolvarea</button>`;
      else html = `<b>Indiciul 3:</b> Mai încearcă o dată cu indiciile de până acum. După a doua verificare îți pot arăta și rezolvarea explicată.`;
      box.innerHTML = `<span class="ic-slot">${ic('hint')}</span> ${html}`;
      const sb = $('#btnSolution', box);
      if (sb) sb.addEventListener('click', () => {
        r.support = true; const ex = api.solution(); touched();
        box.innerHTML = `<span class="ic-slot">${ic('hint')}</span> <b>Rezolvarea explicată:</b> ${esc(ex || '')} Acum apasă „Verifică”.`;
        Ui.sayDesk('Uite cum se rezolvă. Acum verifică tu!', 'kind'); Sound.play('elf');
      });
    }
    function onHint() {
      if (!cur || cur.r.status === 'done') return;
      cur.r.hints = (cur.r.hints || 0) + 1;
      cur.hintStep = Math.min((cur.hintStep || 0) + 1, 3);
      hint(cur.hintStep); touched(); Sound.play('elf');
      Ui.sayDesk(pick(['Hai să ne gândim împreună.', 'Un indiciu mic, pas cu pas.', 'Uite ce te poate ajuta.']), 'think');
    }

    function onCheck() {
      if (!cur || cur.r.status === 'done') return;
      Voice.stop();
      const { t, r, api } = cur, res = api.check();
      if (res.state === 'incomplete') { feedback('try', esc(res.msg)); Sound.play('tap'); Ui.sayDesk(pick(['Încă puțin!', 'Aproape gata!']), 'kind'); return; }
      r.attempts = (r.attempts || 0) + 1;
      if (res.state === 'ok') { deliver(res); return; }
      r.wrong = (r.wrong || 0) + 1;
      // indiciile apar treptat: după prima verificare – indiciul 1, după a doua – indiciul țintit
      const step = Math.min(r.wrong, 2);
      cur.hintStep = Math.max(cur.hintStep || 0, step);
      hint(cur.hintStep);
      feedback('try', `${ic('undo')} ${esc(res.msg)}<small>Poți modifica alegerile și verifica din nou. ${r.wrong >= 2 ? 'Dacă ai nevoie, apasă „Indiciu” pentru rezolvarea explicată.' : 'Citește indiciul de mai sus.'}</small>`);
      Sound.play('try');
      Ui.sayDesk(pick(['Nu-i nimic! Greșelile ne arată unde să ne uităm.', 'Mai privește o dată. Știu că poți!', 'Hai să mai încercăm, pas cu pas.']), 'kind', 3000);
      touched(); Store.saveNow();
    }

    function deliver(res) {
      const { l, i, t, r } = cur;
      r.status = 'done'; r.answer = res.summary; r.open = !!res.open; r.doneAt = new Date().toISOString();
      r.firstTry = !res.open && r.wrong === 0 && !r.support;
      cur.justDone = true;
      const gained = Rewards.onDeliver(l, i, r, t);
      Store.saveNow();
      // ștampila, sunetul, bucuria
      const pm = $('#postmark'); pm.classList.remove('show'); void pm.offsetWidth; pm.classList.add('show');
      Sound.play('stamp'); setTimeout(() => Sound.play('deliver'), 260);
      const praise = res.open ? 'Mesajul tău a fost livrat! Îl veți citi împreună cu învățătorul.' : r.support ? 'Ai livrat scrisoarea cu ajutorul rezolvării explicate. Data viitoare vei reuși și singur(ă)!' : r.wrong ? 'Ai revenit, ai verificat și ai reușit. Asta înseamnă perseverență!' : 'Corect din prima! Ai lucrat cu atenție.';
      feedback('ok', `${ic('check')} ${praise}<small>${esc(t.explain || '')}</small>`);
      Ui.mood($('#deskElf .elf'), 'cheer', 2600); Ui.sayDesk(pick(['Livrat cu bucurie!', 'Bravo! Scrisoarea pleacă la destinatar!', 'Ce bucurie! Încă un gând bun livrat.']));
      Ui.confetti(50);
      $('#btnHint').hidden = true; $('#btnCheck').hidden = true; $('#btnClear').hidden = true; $('#btnNext').hidden = false;
      const rw = $('#reward');
      rw.innerHTML = `${window.ART.stamp(t.motif, l, '')}<b>Timbru nou: ${esc(Bank.MOTIF_NAME[t.motif])}</b>${gained.map(b => `<div>${window.ART.badge(b.sym)}<b>Insignă: ${esc(b.name)}</b></div>`).join('')}`;
      rw.hidden = false;
      renderReflect();
      $('#btnNext').focus({ preventScroll: true });
      const left = Bank.level(l).tasks.filter((_, k) => Store.rec(l, k).status !== 'done' && !Bank.task(l, k).invalid).length;
      $('#btnNext').innerHTML = `${ic('mail')} ${left ? 'Următoarea scrisoare' : 'Înapoi la oficiu'}`;
    }

    function renderReflect() {
      const { r } = cur, box = $('#reflect'); box.hidden = false;
      const q = (key, label, opts) => `<p>${label}</p><div class="opts">${opts.map(([v, t]) => `<button type="button" data-q="${key}" data-v="${v}" aria-pressed="${r.reflection?.[key] === v}">${t}</button>`).join('')}</div>`;
      box.innerHTML = `${q('feel', 'Cum ți s-a părut scrisoarea?', [['usor', 'Ușoară'], ['potrivit', 'Potrivită'], ['greu', 'Provocatoare']])}${q('how', 'Cum ai lucrat?', [['singur', 'Singur(ă)'], ['coleg', 'Cu un coleg'], ['adult', 'Cu sprijinul adultului']])}`;
    }
    $('#reflect').addEventListener('click', e => {
      const b = e.target.closest('[data-q]'); if (!b || !cur) return;
      const r = cur.r; r.reflection = r.reflection || {};
      const first = !r.reflection.feel && !r.reflection.how;
      r.reflection[b.dataset.q] = b.dataset.v;
      if (first) S.reflections = (S.reflections || 0) + 1;
      $$(`[data-q="${b.dataset.q}"]`, $('#reflect')).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      const got = Rewards.onReflect(r);
      if (got.length) { Ui.toast(`Insignă nouă: ${got.map(x => x.name).join(', ')}`); Sound.play('success'); }
      Sound.play('tap'); Store.saveNow();
    });

    function close() {
      Voice.stop();
      const just = cur && cur.justDone, l = cur?.l, i = cur?.i;
      cur = null;
      if (dlg.open) dlg.close();
      Store.saveNow(); Main.render();
      if (just) {
        const b = $(`.env-btn[data-i="${i}"]`); b?.classList.add('just-done');
        $$('#stampSlots i')[i]?.classList.add('pop');
        const left = Bank.level(l).tasks.length - Main.done(l);
        if (!left) { Ui.sayMain('Toate scrisorile au fost livrate cu bucurie! Mulțumesc pentru ajutor!', 'cheer', 6000); Sound.play('fanfare'); Ui.confetti(90); }
        else Ui.sayMain(pick(['Încă o scrisoare livrată! Mulțumesc!', 'Bravo! Ce plic alegi acum?']), 'happy');
      }
    }
    function next() {
      const l = cur?.l ?? S.level;
      close();
      const nextI = Main.order(l).find(k => Store.rec(l, k).status !== 'done' && !Bank.task(l, k).invalid);
      if (nextI != null) setTimeout(() => open(nextI, $(`.env-btn[data-i="${nextI}"]`)), reduced() ? 0 : 700);
    }
    function clear() { if (!cur?.api.clear) return; cur.api.clear(); feedback('', ''); Sound.play('tap'); touched(); }

    $('#btnCheck').addEventListener('click', onCheck);
    $('#btnHint').addEventListener('click', onHint);
    $('#btnClear').addEventListener('click', clear);
    $('#btnNext').addEventListener('click', next);
    $('#btnBack').addEventListener('click', close);
    dlg.addEventListener('cancel', e => { e.preventDefault(); close(); });
    dlg.addEventListener('close', () => { if (cur) close(); });
    $('#btnSpeak').addEventListener('click', e => {
      if (!cur) return; const t = cur.t;
      const extra = t.mode === 'choice' ? ' Variantele: ' + $$('.choice span:not(.key):not(.mark)', $('#work')).map(x => x.textContent).join('; ') : (t.items ? ' Cartonașele: ' + t.items.join('; ') : '');
      Voice.speak(`${t.title}. ${t.question}${extra}`, e.currentTarget);
    });
    return { open, close, touched, isOpen: () => !!cur };
  })();

  /* ═════════ 11. Rewards – timbre și insigne ═════════ */
  const Rewards = (() => {
    const BADGES = [
      { id: 'first', sym: 'first', name: 'Primul plic livrat', desc: 'Ai livrat prima scrisoare.' },
      { id: 'level', sym: 'level', name: 'Poștaș de nădejde', desc: 'Ai livrat toate scrisorile unui nivel.' },
      { id: 'persevere', sym: 'persevere', name: 'Perseverență', desc: 'Ai revenit asupra unui răspuns și ai reușit.' },
      { id: 'thinker', sym: 'thinker', name: 'Gândire atentă', desc: 'Ai folosit un indiciu și apoi ai rezolvat singur(ă).' },
      { id: 'writer', sym: 'writer', name: 'Condei fermecat', desc: 'Ai redactat și ai livrat un mesaj.' },
      { id: 'selfcheck', sym: 'selfcheck', name: 'Autocorectare', desc: 'Ai verificat toate criteriile înainte de livrare.' },
      { id: 'together', sym: 'together', name: 'Împreună', desc: 'Ai lucrat alături de un coleg.' },
      { id: 'reflect', sym: 'reflect', name: 'Mă cunosc', desc: 'Ai răspuns la 5 reflecții despre învățare.' },
      { id: 'collector', sym: 'collector', name: 'Colecționar de timbre', desc: 'Ai strâns 10 timbre.' },
      { id: 'master', sym: 'master', name: 'Marele poștaș', desc: 'Ai livrat toate scrisorile, la toate nivelurile.' }
    ];
    const give = (id, out) => { if (!S.badges[id]) { S.badges[id] = new Date().toISOString(); out.push(BADGES.find(b => b.id === id)); } };
    const totalDone = () => Bank.levels.reduce((s, L, l) => s + L.tasks.filter((_, i) => Store.rec(l, i).status === 'done').length, 0);
    const totalTasks = () => Bank.levels.reduce((s, L) => s + L.tasks.length, 0);
    function onDeliver(l, i, r, t) {
      const out = [];
      S.stamps[`${l}-${i}`] = new Date().toISOString();
      give('first', out);
      if (Main.done(l) === Bank.level(l).tasks.length) give('level', out);
      if (r.wrong > 0 && !r.support && !r.open) give('persevere', out);
      if (r.hints > 0 && !r.support && !r.open) give('thinker', out);
      if (r.open) { give('writer', out); if (Array.isArray(r.draft.crit) && r.draft.crit.length && r.draft.crit.every(Boolean)) give('selfcheck', out); }
      if (Object.keys(S.stamps).length >= 10) give('collector', out);
      if (totalDone() === totalTasks()) give('master', out);
      return out;
    }
    function onReflect(r) {
      const out = [];
      if (r.reflection.how === 'coleg') give('together', out);
      if ((S.reflections || 0) >= 5) give('reflect', out);
      return out;
    }
    function renderAlbum() {
      const n = Object.keys(S.stamps).length;
      $('#albumSub').textContent = `${S.name ? S.name + ' · ' : ''}${n} din ${totalTasks()} timbre · ${Object.keys(S.badges).length} din ${BADGES.length} insigne`;
      $('#albumLevels').innerHTML = Bank.levels.map((L, l) => `<div class="album-level"><h4>${esc(L.name)}</h4><div class="stamps">${L.tasks.map((t, i) => {
        const got = !!S.stamps[`${l}-${i}`];
        return `<div class="stamp-card ${got ? '' : 'missing'}">${window.ART.stamp(t.motif, l, '')}<span>${got ? esc(Bank.MOTIF_NAME[t.motif]) : 'încă nelivrată'}</span><small>${esc(t.title)}</small></div>`;
      }).join('')}</div></div>`).join('');
      $('#albumBadges').innerHTML = BADGES.map(b => `<div class="badge-card ${S.badges[b.id] ? '' : 'locked'}">${window.ART.badge(b.sym)}<div><b>${esc(b.name)}</b>${esc(b.desc)}${S.badges[b.id] ? '' : '<br><small>încă neprimită</small>'}</div></div>`).join('');
    }
    return { onDeliver, onReflect, renderAlbum, BADGES };
  })();

  /* ═════════ 12. Report – raportul poștei ═════════ */
  const Report = (() => {
    const RES = {
      first: ['res-first', 'Corect din prima încercare'],
      retry: ['res-retry', 'Corect după revenire'],
      support: ['res-support', 'Rezolvat cu sprijin'],
      open: ['res-open', 'Răspuns deschis – de discutat'],
      migrated: ['res-first', 'Livrat (versiunea 1.0)'],
      progress: ['res-none', 'Început'],
      none: ['res-none', 'Nedeschis']
    };
    const FEEL = { usor: 'ușoară', potrivit: 'potrivită', greu: 'provocatoare' }, HOW = { singur: 'singur(ă)', coleg: 'cu un coleg', adult: 'cu sprijinul adultului' };
    function result(r, t) {
      if (r.status === 'done') { if (r.migrated && r.firstTry == null) return 'migrated'; if (t.mode === 'write') return 'open'; if (r.support) return 'support'; return r.wrong ? 'retry' : 'first'; }
      return r.status === 'progress' ? 'progress' : 'none';
    }
    function observations(l) {
      const L = Bank.level(l), recs = L.tasks.map((_, i) => Store.rec(l, i)), out = [];
      const closed = L.tasks.map((t, i) => [t, recs[i]]).filter(([t, r]) => t.mode !== 'write' && r.status === 'done');
      const first = closed.filter(([, r]) => result(r, {}) === 'first').length;
      if (closed.length) out.push(`A rezolvat din prima încercare ${first} din ${closed.length} sarcini cu răspuns închis finalizate.`);
      const hard = { order: 'succesiunea logică sau temporală – se recomandă ordonarea cu suport concret (cartonașe, imagini) și verbalizarea „mai întâi… apoi… la final…”', classify: 'aplicarea criteriului de clasificare – se recomandă formularea criteriului cu voce tare înainte de sortare', choice: 'lectura atentă a cerinței – se recomandă reformularea cerinței cu propriile cuvinte înainte de alegere' };
      Object.keys(hard).forEach(m => { const list = L.tasks.filter((t, i) => t.mode === m && recs[i].wrong > 0); if (list.length) out.push(`A revenit asupra răspunsului la: ${list.map(t => `„${t.title}”`).join(', ')}. Aspect de urmărit: ${hard[m]}.`); });
      const sup = L.tasks.filter((t, i) => recs[i].support);
      if (sup.length) out.push(`A cerut rezolvarea explicată la: ${sup.map(t => `„${t.title}”`).join(', ')}. Se recomandă reluarea sarcinii împreună, cu sprijin gradual.`);
      const open = L.tasks.filter((t, i) => t.mode === 'write' && recs[i].status === 'done');
      if (open.length) out.push('Răspunsul deschis se discută cu elevul pe baza criteriilor de mai jos. Aplicația nu acordă calificative automate.');
      const hardFelt = L.tasks.filter((t, i) => recs[i].reflection?.feel === 'greu');
      if (hardFelt.length) out.push(`Elevul a considerat provocatoare: ${hardFelt.map(t => `„${t.title}”`).join(', ')}.`);
      if (!out.length) out.push('Nu există încă date suficiente pentru observații. Elevul nu a finalizat sarcini la acest nivel.');
      return out;
    }
    function levelHtml(l, editable) {
      const L = Bank.level(l), recs = L.tasks.map((_, i) => Store.rec(l, i));
      const done = recs.filter(r => r.status === 'done').length;
      const cnt = k => L.tasks.filter((t, i) => result(recs[i], t) === k).length;
      const hints = recs.reduce((s, r) => s + (r.hints || 0), 0);
      const rows = Main.order(l).map((i, pos) => {
        const t = L.tasks[i], r = recs[i], res = result(r, t), [cls, txt] = RES[res];
        const ans = r.status === 'done' ? (r.answer || '—') : (t.mode === 'write' && r.draft?.text ? `(ciornă) ${r.draft.text}` : '—');
        const refl = r.reflection && (r.reflection.feel || r.reflection.how) ? `${r.reflection.feel ? 'A găsit-o ' + FEEL[r.reflection.feel] : ''}${r.reflection.feel && r.reflection.how ? '; ' : ''}${r.reflection.how ? 'a lucrat ' + HOW[r.reflection.how] : ''}` : '—';
        return `<tr><td>${pos + 1}. <b>${esc(t.title)}</b><small>${esc(t.focus || '')}</small></td><td>${esc(Bank.MODE[t.mode]?.label || t.mode)}</td><td><span class="res ${cls}">${txt}</span></td>
          <td>${plural(r.attempts || 0, 'verificare', 'verificări')}${r.wrong ? `, ${plural(r.wrong, 'revenire', 'reveniri')}` : ''}</td><td>${r.hints || 0}${r.support ? ' + rezolvare explicată' : ''}</td><td>${esc(ans)}</td><td>${esc(refl)}</td></tr>`;
      }).join('');
      const opens = L.tasks.map((t, i) => [t, recs[i]]).filter(([t]) => t.mode === 'write').map(([t, r]) => {
        const crit = Array.isArray(t.criteria) ? t.criteria : [], self = r.draft?.crit || [];
        const text = r.status === 'done' ? r.answer : r.draft?.text;
        return `<div class="open"><b>${esc(t.title)}</b> – <span class="muted-note">${esc(t.question)}</span>
          <blockquote>${text ? esc(text) : '<i>Răspunsul nu a fost încă redactat.</i>'}</blockquote>
          ${crit.length ? `<div class="crit"><span class="h">Criteriu</span><span class="h">Autoevaluarea elevului</span><span class="h">Cadrul didactic</span>
            ${crit.map((c, k) => `<span>${esc(c)}</span><span>${self[k] ? '✓ bifat' : '☐ nebifat'}</span><span><span class="box"></span> realizat <span class="box"></span> în curs</span>`).join('')}</div>`
            : `<p class="muted-note">Criteriu de evaluare: ${esc(t.explain || '')}</p>`}
          <p class="muted-note">Fără calificativ automat: produsul se discută cu elevul.</p></div>`;
      }).join('');
      const notes = S.notes[l] || '';
      return `<section class="r-level">
        <h3>${esc(L.name)}</h3>
        <div class="kpis">
          <div><b>${done} / ${L.tasks.length}</b>scrisori livrate</div>
          <div><b>${cnt('first') + cnt('migrated')}</b>corecte din prima încercare</div>
          <div><b>${cnt('retry')}</b>corecte după revenire</div>
          <div><b>${cnt('support')}</b>rezolvate cu sprijin</div>
          <div><b>${cnt('open')}</b>răspunsuri deschise</div>
          <div><b>${hints}</b>indicii folosite</div>
        </div>
        <table><thead><tr><th>Scrisoarea și competența exersată</th><th>Tip</th><th>Rezultat</th><th>Proces</th><th>Indicii</th><th>Răspunsul elevului</th><th>Reflecția elevului</th></tr></thead><tbody>${rows}</tbody></table>
        <h3>Răspunsuri deschise și criterii de evaluare</h3>${opens}
        <h3>Observații pentru cadrul didactic</h3>
        <ul class="auto-obs">${observations(l).map(o => `<li>${esc(o)}</li>`).join('')}</ul>
        ${editable ? `<textarea class="notes" data-notes="${l}" placeholder="Observațiile dumneavoastră (se salvează pe acest dispozitiv)…">${esc(notes)}</textarea>` : `<p>${notes ? esc(notes).replace(/\n/g, '<br>') : '<span class="muted-note">Observații: ………………………………………………………………………………………</span>'}</p>`}
      </section>`;
    }
    function html(scope, editable, logoSrc) {
      const levels = scope === 'all' ? Bank.levels.map((_, l) => l) : [S.level];
      return `<div class="report">
        <div class="r-head"><img src="${logoSrc || $('.logo').currentSrc || $('.logo').src}" alt="Sigla CRED ÎN EDUCAȚIE"><div>
          <p><b>Poșta Magică – Raportul poștei</b></p>
          <p>Elev: <b>${esc(S.name || 'nespecificat')}</b> · Nivel: <b>${scope === 'all' ? 'toate nivelurile' : esc(Bank.level(S.level).name)}</b></p>
          <p class="muted-note">Generat la ${today()} · Timbre: ${Object.keys(S.stamps).length} · Insigne: ${Object.keys(S.badges).length}</p></div></div>
        ${levels.map(l => levelHtml(l, editable)).join('')}
        <p class="muted-note">Raport generat local de Poșta Magică V2.0 – CRED ÎN EDUCAȚIE. Datele rămân pe acest dispozitiv. „Învăț cu sens. Gândesc cu încredere. Cresc prin descoperire.”</p>
      </div>`;
    }
    const scope = () => $('input[name=scope]:checked').value;
    function render() { $('#reportView').innerHTML = html(scope(), true); }
    $('#reportView').addEventListener('input', e => { const t = e.target.closest('[data-notes]'); if (t) { S.notes[t.dataset.notes] = t.value; Store.save(); } });
    $$('input[name=scope]').forEach(r => r.addEventListener('change', render));
    function print() {
      $('#printArea').innerHTML = html(scope(), false);
      Ui.toast('Pentru PDF: în fereastra de tipărire alege „Salvează ca PDF”.', 4000);
      setTimeout(() => { window.print(); }, 60);
    }
    addEventListener('afterprint', () => { $('#printArea').innerHTML = ''; });
    function logoDataUrl() {
      try { const img = $('.logo'), c = document.createElement('canvas'); c.width = c.height = 160; c.getContext('2d').drawImage(img, 0, 0, 160, 160); return c.toDataURL('image/png'); } catch { return ''; }
    }
    function download() {
      const css = [...document.styleSheets].flatMap(ss => { try { return [...ss.cssRules].map(r => r.cssText).filter(t => /\.report|\.res|:root/.test(t) && !/@font-face/.test(t)); } catch { return []; } }).join('\n');
      const doc = `<!DOCTYPE html><html lang="ro"><head><meta charset="utf-8"><title>Raportul poștei – ${esc(S.name || 'elev')}</title><style>${css}body{font-family:Arial,sans-serif;max-width:1000px;margin:24px auto;padding:0 16px;color:#24324a}</style></head><body>${html(scope(), false, logoDataUrl())}</body></html>`;
      const a = el('a'); a.href = URL.createObjectURL(new Blob([doc], { type: 'text/html' }));
      a.download = `Raport_Posta_Magica_${(S.name || 'elev').replace(/[^\p{L}\p{N}]+/gu, '_')}_${new Date().toISOString().slice(0, 10)}.html`;
      document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
      Ui.toast('Raportul a fost descărcat. Îl poți deschide în orice browser.');
    }
    $('#btnPrint').addEventListener('click', print);
    $('#btnDownload').addEventListener('click', download);
    return { render, html, download };
  })();

  /* ═════════ 13. Boot – comenzi și pornire ═════════ */
  const levelOptions = Bank.levels.map((L, i) => `<option value="${i}">${esc(L.name)}</option>`).join('');
  $('#levelSelect').innerHTML = levelOptions; $('#introLevel').innerHTML = levelOptions;
  if (!Bank.ok) { document.body.insertAdjacentHTML('afterbegin', '<p style="background:#fff;padding:20px;color:#8f1a23">Banca de sarcini nu a putut fi încărcată. Fișierul pare incomplet.</p>'); return; }
  if (!(S.level >= 0 && S.level < Bank.levels.length)) S.level = 0;

  function applySettings() {
    const reduce = S.reduce == null ? matchMedia('(prefers-reduced-motion: reduce)').matches : S.reduce;
    document.body.classList.toggle('reduce-motion', reduce);
    document.body.classList.toggle('motion-ok', !reduce);
    $('#btnMotion').setAttribute('aria-pressed', String(reduce));
    $('#btnSound').setAttribute('aria-pressed', String(S.sound));
    $('#btnSound .ic-slot').innerHTML = ic(S.sound ? 'sound' : 'mute');
    $('#btnSound b').textContent = S.sound ? 'Sunet pornit' : 'Sunet oprit';
  }
  $('#btnSound').addEventListener('click', () => { S.sound = !S.sound; Store.saveNow(); applySettings(); if (S.sound) { Sound.unlock(); Sound.play('elf'); } Ui.toast(S.sound ? 'Sunetul este pornit.' : 'Sunetul este oprit.'); });
  $('#btnMotion').addEventListener('click', () => { const now = document.body.classList.contains('reduce-motion'); S.reduce = !now; Store.saveNow(); applySettings(); Ui.toast(S.reduce ? 'Animațiile sunt reduse.' : 'Animațiile sunt pornite.'); });

  $('#studentName').addEventListener('input', e => { S.name = e.target.value.trim().slice(0, 40); $('#hudName').textContent = S.name || 'Ajutorul spiridușului'; Store.save(); });
  $('#levelSelect').addEventListener('change', e => {
    S.level = +e.target.value; Store.saveNow(); Main.render();
    const n = Main.done(S.level);
    Ui.sayMain(`${Bank.level(S.level).name}: ${n ? `ai livrat deja ${n} din 5 scrisori.` : 'cinci scrisori noi te așteaptă!'}`, 'wow');
    Ui.toast('Fiecare nivel își păstrează separat progresul și răspunsurile.');
  });

  // regenerarea: amestecă plicurile și readuce pe masă cartonașele nefinalizate (textele scrise rămân)
  $('#btnShuffle').addEventListener('click', async () => {
    const l = S.level, L = Store.levelState(l);
    const busy = Bank.level(l).tasks.some((t, i) => { const r = Store.rec(l, i); return r.status !== 'done' && t.mode !== 'write' && ((r.draft.place && Object.keys(r.draft.place).length) || (r.draft.slots && r.draft.slots.some(x => x != null)) || r.draft.sel != null); });
    if (busy && (await Ui.confirm('Regenerezi activitatea?', 'Plicurile se amestecă, iar cartonașele așezate în scrisorile <b>nelivrate</b> revin pe masă. Scrisorile livrate și textele scrise rămân neschimbate.', [['', 'Renunț', 'btn-ghost'], ['yes', 'Da, regenerează', 'btn-red']])) !== 'yes') return;
    L.order = shuffle(range(Bank.level(l).tasks.length));
    Bank.level(l).tasks.forEach((t, i) => { const r = Store.rec(l, i); if (r.status !== 'done' && t.mode !== 'write') { r.draft = {}; if (!r.attempts) r.status = 'new'; } });
    Store.saveNow(); Main.render(); Sound.play('deliver');
    Ui.sayMain('Am rearanjat plicurile pe tejghea! Conținutul scrisorilor a rămas același.', 'happy');
  });

  $('#btnReset').addEventListener('click', async () => {
    const lvl = Bank.level(S.level).name;
    const v = await Ui.confirm('Reiei activitatea?', `Poți reporni doar nivelul <b>${esc(lvl)}</b> sau toate nivelurile. <b>Răspunsurile scrise vor fi șterse.</b> Dacă vrei să le păstrezi, descarcă mai întâi raportul.`,
      [['', 'Renunț', 'btn-ghost'], ['report', 'Descarcă raportul', 'btn-gold'], ['level', `Doar ${lvl}`, 'btn-navy'], ['all', 'Toate nivelurile', 'btn-red']]);
    if (v === 'report') { $('input[name=scope][value=all]').checked = true; Report.download(); return; }
    if (v === 'level') {
      S.levels[S.level] = { order: null, tasks: {} };
      Object.keys(S.stamps).filter(k => k.startsWith(S.level + '-')).forEach(k => delete S.stamps[k]);
      delete S.notes[S.level];
    } else if (v === 'all') {
      const keep = { name: S.name, level: S.level, sound: S.sound, reduce: S.reduce, introDone: true };
      Object.keys(S).forEach(k => delete S[k]); Object.assign(S, Store.fresh(), keep);
    } else return;
    Store.saveNow(); Main.render(); Ui.toast('Poșta este pregătită pentru o nouă rundă!'); Ui.sayMain('Am pregătit plicuri noi pe tejghea!', 'happy');
  });

  $('#btnAlbum').addEventListener('click', () => { Rewards.renderAlbum(); $('#dlgAlbum').showModal(); Sound.play('tap'); });
  $('#btnReport').addEventListener('click', () => { Report.render(); $('#dlgReport').showModal(); Sound.play('tap'); });
  $('#btnHelp').addEventListener('click', () => { $('#dlgHelp').showModal(); Sound.play('tap'); });
  document.addEventListener('click', e => { const c = e.target.closest('[data-close]'); if (c) c.closest('dialog').close(); });

  // ecran complet, permanent
  const fsEl = document.documentElement;
  async function toggleFull() {
    try {
      if (document.fullscreenElement || document.webkitFullscreenElement) await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      else await (fsEl.requestFullscreen || fsEl.webkitRequestFullscreen).call(fsEl);
    } catch { Ui.toast('Ecranul complet nu este disponibil în acest browser. Încearcă tasta F11.'); }
  }
  function onFs() {
    const on = !!(document.fullscreenElement || document.webkitFullscreenElement);
    $('#btnFull').setAttribute('aria-pressed', String(on));
    $('#btnFull').innerHTML = `${ic(on ? 'unfull' : 'full')}<b>${on ? 'Ieși din ecran complet' : 'Ecran complet'}</b>`;
  }
  $('#btnFull').addEventListener('click', toggleFull);
  document.addEventListener('fullscreenchange', onFs); document.addEventListener('webkitfullscreenchange', onFs);

  // bun venit
  $('#introForm').addEventListener('submit', e => {
    e.preventDefault();
    S.name = $('#introName').value.trim().slice(0, 40); S.level = +$('#introLevel').value; S.introDone = true;
    Store.saveNow(); $('#dlgIntro').close(); Sound.unlock(); Sound.play('deliver'); Main.render();
    Ui.sayMain(`Bine ai venit${S.name ? ', ' + S.name : ''}! Alege un plic de pe tejghea.`, 'cheer', 5000);
  });
  $('#dlgIntro').addEventListener('close', () => { if (!S.introDone) { S.introDone = true; Store.saveNow(); Main.render(); } });
  addEventListener('pointerdown', () => Sound.unlock(), { once: true });

  applySettings();
  Main.render();
  if (!S.introDone) { $('#introName').value = S.name; $('#introLevel').value = String(S.level); $('#dlgIntro').showModal(); }
  else setTimeout(() => Ui.sayMain(`Bine ai revenit${S.name ? ', ' + S.name : ''}! Ce plic deschidem azi?`, 'happy'), 600);
  window.__posta = { Bank, Store }; // pentru testele automate și depanare
})();
