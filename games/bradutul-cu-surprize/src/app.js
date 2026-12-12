/* Brăduțul cu surprize – CRED în Educație
 * Joc educativ de iarnă pentru clasele pregătitoare – a IV-a. Funcționează offline, fără server. */
(() => {
  'use strict';

  // ───────────────────────── Date fixe ─────────────────────────
  const W = 1672, H = 941; // dimensiunile ilustrației; toate coordonatele de mai jos sunt în pixeli ai imaginii
  const BANK = window.BRADUT_BANK || [];
  const STORE_KEY = 'bradut-cred-v6';
  const ROUND = 20;

  // centrul și raza fiecărui glob pictat pe brad
  const SPOTS = [
    [705, 198, 42], [840, 208, 42],
    [632, 290, 42], [770, 285, 42], [908, 308, 42],
    [577, 392, 43], [700, 382, 43], [835, 382, 43], [970, 412, 42],
    [642, 490, 44], [768, 468, 44], [898, 492, 44],
    [520, 530, 44], [1032, 532, 42],
    [588, 612, 46], [715, 590, 47], [845, 617, 48], [965, 607, 45],
    [492, 672, 46], [1096, 688, 46]
  ];

  const CATS = {
    log:  { name: 'Logică',           icon: '🧩', color: '#0d8487', rect: null }, // fără indicator pictat în ilustrație
    ro:   { name: 'Limba română',     icon: '📖', color: '#1f4e9c', rect: [1400, 295, 1652, 358] },
    mate: { name: 'Matematică',       icon: '🔢', color: '#6b3fa0', rect: [1382, 365, 1652, 430] },
    st:   { name: 'Științe',          icon: '🌿', color: '#2a8a45', rect: [1400, 437, 1647, 502] },
    cg:   { name: 'Cultură generală', icon: '🌍', color: '#1b78ad', rect: [1385, 507, 1658, 570] },
    cr:   { name: 'Creativitate',     icon: '🎨', color: '#d2542a', rect: [1398, 578, 1654, 642] }
  };
  const CAT_KEYS = Object.keys(CATS);
  const SIGN_KEYS = CAT_KEYS.filter(k => CATS[k].rect); // categoriile care au indicator pe scenă
  const GRADES = ['Clasa pregătitoare', 'Clasa I', 'Clasa a II-a', 'Clasa a III-a', 'Clasa a IV-a'];
  const GRADE_SHORT = ['Pregătitoare', 'Clasa I', 'Clasa a II-a', 'Clasa a III-a', 'Clasa a IV-a'];
  const TEAMS = [
    { name: 'Echipa Roșie', color: '#c8262d' },
    { name: 'Echipa Albastră', color: '#1f4e9c' },
    { name: 'Echipa Aurie', color: '#c98407' },
    { name: 'Echipa Verde', color: '#23864a' }
  ];
  const SAY = {
    hello: ['Salut! Sunt spiridușul bradului. Alege un glob! 🎄', 'Bine ai venit! Ce surpriză alegi primul?'],
    right: ['Bravo! ⭐', 'Super!', 'Excelent!', 'Ești o stea! ✨', 'Felicitări!', 'Minunat!', 'Așa da! 🎉', 'Genial!'],
    half: ['Bravo că ai mai încercat!', 'Ai reușit! 👏', 'Perseverența câștigă!'],
    miss: ['Nu-i nimic, învățăm împreună!', 'Data viitoare reușești! 💪', 'Greșind învățăm!'],
    idle: ['Hai, alege un glob!', 'Fiecare glob ascunde o surpriză…', 'Undeva se ascunde un glob magic ✨', 'Îmi plac copiii curioși!', 'Respiră adânc: poți!', 'Ce frumos strălucește bradul azi!', 'Ho-ho-ho! Ups, asta e replica lui Moș Crăciun! 😄'],
    magic: ['Wow! Ați găsit globul magic! ✨', 'Glob magic! Puncte duble! 🌟'],
    star: ['Steaua veghează asupra voastră! ⭐', 'Sclipici de stea pentru toată clasa! ✨'],
    logo: ['CRED în Educație: învăț, descopăr, creez, reușesc! 💙💛❤️']
  };

  // ───────────────────────── Utilitare ─────────────────────────
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const shuffle = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const de = n => ((n % 100 === 0 && n !== 0) || n % 100 >= 20 ? 'de ' : ''); // „20 de puncte”, dar „15 puncte”
  const pts = n => `${n} ${de(n)}${n === 1 ? 'punct' : 'puncte'}`;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const px = (v, total) => `${(v / total) * 100}%`;

  /** Așază un element peste un dreptunghi al ilustrației și îi dă ca fundal exact bucata de imagine de dedesubt. */
  function placeArt(el, x0, y0, x1, y1, withArt = true) {
    const w = x1 - x0, h = y1 - y0;
    Object.assign(el.style, { left: px(x0, W), top: px(y0, H), width: px(w, W), height: px(h, H) });
    if (withArt) {
      el.style.backgroundSize = `${(W / w) * 100}% ${(H / h) * 100}%`;
      el.style.backgroundPosition = `${(x0 / (W - w)) * 100}% ${(y0 / (H - h)) * 100}%`;
    }
  }

  const store = {
    load() { try { return JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch { return {}; } },
    save(d) { try { localStorage.setItem(STORE_KEY, JSON.stringify(d)); } catch { /* mod privat / file:// */ } }
  };

  // ───────────────────────── Stare ─────────────────────────
  const saved = store.load();
  const settings = Object.assign({
    grade: '2', teams: 1, timer: 0, cats: [...CAT_KEYS],
    names: TEAMS.map(t => t.name), sound: true, music: false
  }, saved.settings || {});
  let game = saved.game && saved.game.items && saved.game.items.length ? saved.game : null;
  let used = Array.isArray(saved.used) ? saved.used : [];
  const persist = () => store.save({ settings, game, used: used.slice(-400) });

  // ───────────────────────── Sunet (sintetizat, fără fișiere) ─────────────────────────
  const Sound = (() => {
    let ctx = null, master = null, musicGain = null, musicTimer = null, nextNote = 0, step = 0;
    const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
    function ensure() {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
        master = ctx.createGain(); master.gain.value = 0.9;
        const comp = ctx.createDynamicsCompressor();
        master.connect(comp); comp.connect(ctx.destination);
        musicGain = ctx.createGain(); musicGain.gain.value = 0.0; musicGain.connect(master);
      }
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    }
    function note(freq, t, dur, { type = 'sine', vol = 0.2, attack = 0.005, out = null, detune = 0 } = {}) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.value = freq; o.detune.value = detune;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(out || master);
      o.start(t); o.stop(t + dur + 0.05);
    }
    function bell(freq, t, dur = 1.2, vol = 0.16, out) {
      note(freq, t, dur, { type: 'sine', vol, out });
      note(freq * 2.01, t, dur * 0.6, { type: 'sine', vol: vol * 0.35, out });
      note(freq * 3.98, t, dur * 0.25, { type: 'triangle', vol: vol * 0.12, out });
    }
    const fx = {
      tap() { const t = ctx.currentTime; note(1320, t, 0.06, { type: 'triangle', vol: 0.08 }); },
      open() { const t = ctx.currentTime; [72, 76, 79, 84, 88].forEach((m, i) => bell(mtof(m), t + i * 0.06, 0.7, 0.12)); },
      right() { const t = ctx.currentTime; [72, 76, 79].forEach(m => bell(mtof(m), t, 1.3, 0.14)); [84, 88, 91, 96].forEach((m, i) => bell(mtof(m), t + 0.12 + i * 0.07, 0.6, 0.07)); },
      half() { const t = ctx.currentTime; [69, 72, 76].forEach((m, i) => bell(mtof(m), t + i * 0.09, 0.9, 0.12)); },
      wrong() { const t = ctx.currentTime; note(mtof(64), t, 0.22, { type: 'triangle', vol: 0.12 }); note(mtof(60), t + 0.16, 0.35, { type: 'triangle', vol: 0.12 }); },
      tick() { const t = ctx.currentTime; note(1800, t, 0.03, { type: 'square', vol: 0.03 }); },
      magic() { const t = ctx.currentTime; for (let i = 0; i < 14; i++) bell(mtof(76 + i * 2), t + i * 0.035, 0.5, 0.06); },
      jingle() { const t = ctx.currentTime; for (let i = 0; i < 9; i++) note(2400 + Math.random() * 1600, t + i * 0.045 + Math.random() * 0.02, 0.18, { type: 'triangle', vol: 0.05 }); },
      fanfare() {
        const t = ctx.currentTime;
        [[67, 0], [72, 0.16], [76, 0.32], [79, 0.48], [76, 0.72], [79, 0.88]].forEach(([m, d]) => { note(mtof(m), t + d, 0.3, { type: 'triangle', vol: 0.14 }); bell(mtof(m + 12), t + d, 0.4, 0.05); });
        [72, 76, 79, 84].forEach(m => bell(mtof(m), t + 1.1, 2.2, 0.12));
      }
    };
    // „O, brad frumos” – melodie populară (domeniu public), în stil cutie muzicală
    const A = [[60, 1], [65, .75], [65, .25], [65, 1.5], [67, .5], [69, .75], [69, .25], [69, 1.5], [69, .5], [67, .5], [69, .5], [70, 1], [64, 1], [67, 1], [65, 2]];
    const SONG = [...A, [0, 1], ...A.map(([m, d]) => [m ? m + 12 : 0, d]), [0, 2]];
    const BASS = { 0: 53, 4: 53, 7: 48, 11: 53 };
    const beat = 0.62;
    function scheduleMusic() {
      while (nextNote < ctx.currentTime + 0.4) {
        const [m, d] = SONG[step % SONG.length];
        const idx = step % SONG.length;
        if (m) bell(mtof(m), nextNote, d * beat + 0.9, 0.11, musicGain);
        const b = BASS[idx % A.length];
        if (b && idx < SONG.length - 1) note(mtof(b), nextNote, 1.4, { type: 'sine', vol: 0.07, out: musicGain });
        nextNote += d * beat; step++;
      }
    }
    return {
      play(name) { if (!settings.sound || !ensure()) return; try { fx[name](); } catch { /* ignoră */ } },
      unlock() { if (settings.sound || settings.music) ensure(); },
      music(on) {
        if (!on) { if (musicTimer) { clearInterval(musicTimer); musicTimer = null; } if (musicGain) musicGain.gain.setTargetAtTime(0, ctx.currentTime, 0.15); return; }
        if (!ensure()) return;
        musicGain.gain.setTargetAtTime(settings.sound ? 0.9 : 0, ctx.currentTime, 0.3);
        if (!musicTimer) { nextNote = ctx.currentTime + 0.1; step = 0; musicTimer = setInterval(scheduleMusic, 120); scheduleMusic(); }
      }
    };
  })();

  // ───────────────────────── Citire cu voce tare ─────────────────────────
  const Voice = (() => {
    const synth = window.speechSynthesis;
    let voice = null;
    const find = () => { if (!synth) return; const v = synth.getVoices(); voice = v.find(x => /^ro(-|_|$)/i.test(x.lang)) || null; updateSpeakBtn(); };
    if (synth) { find(); synth.addEventListener?.('voiceschanged', find); }
    function updateSpeakBtn() {
      const b = $('#btnSpeak'); if (!b) return;
      const voices = synth ? synth.getVoices() : [];
      b.hidden = !synth || (voices.length > 0 && !voice);
    }
    return {
      speak(text, btn) {
        if (!synth) return;
        if (synth.speaking) { synth.cancel(); btn?.classList.remove('speaking'); return; }
        const u = new SpeechSynthesisUtterance(text.replace(/\p{Extended_Pictographic}/gu, '').replace(/__+/g, 'ceva'));
        u.lang = 'ro-RO'; if (voice) u.voice = voice; u.rate = 0.92; u.pitch = 1.05;
        btn?.classList.add('speaking');
        u.onend = u.onerror = () => btn?.classList.remove('speaking');
        synth.speak(u);
      },
      stop() { if (synth) synth.cancel(); $('#btnSpeak')?.classList.remove('speaking'); },
      refresh: updateSpeakBtn
    };
  })();

  // ───────────────────────── Efecte: zăpadă, sclipiri, artificii ─────────────────────────
  const FX = (() => {
    const cv = $('#fx'), cx = cv.getContext('2d');
    let w = 0, h = 0, dpr = 1, flakes = [], sparks = [], twinkles = [], running = true, last = 0, boost = 0;
    const PAL = ['#ffd75e', '#ffffff', '#e8343b', '#3d6fd6', '#ffe9a6'];
    function resize() {
      const r = cv.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = r.width; h = r.height; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      cx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = reduceMotion ? 0 : Math.round(Math.min(110, w / 14));
      flakes = Array.from({ length: n }, () => newFlake(true));
    }
    function newFlake(any) {
      const z = Math.random();
      return { x: Math.random() * w, y: any ? Math.random() * h : -10, r: (0.6 + z * 2.2) * (w / 1000), vy: (12 + z * 30) * (w / 1000), sw: Math.random() * 6.28, sa: 6 + Math.random() * 14, o: 0.35 + z * 0.55 };
    }
    function star(x, y, r, rot) {
      cx.beginPath();
      for (let i = 0; i < 8; i++) { const a = rot + (i * Math.PI) / 4, rr = i % 2 ? r * 0.32 : r; cx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
      cx.closePath(); cx.fill();
    }
    function inTree() { // un punct aleator în triunghiul bradului
      for (;;) { const y = 120 + Math.random() * 600, half = ((y - 90) / 630) * 340, x = 765 + (Math.random() * 2 - 1) * half; if (half > 20) return [x, y]; }
    }
    function burst(px0, py0, n = 34, spread = 1) {
      if (reduceMotion) return;
      const s = w / W;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, v = (120 + Math.random() * 260) * s * spread;
        sparks.push({ x: px0 * s, y: py0 * s, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80 * s, life: 0, max: 0.7 + Math.random() * 0.6, r: (4 + Math.random() * 6) * s, c: pick(PAL), rot: Math.random() * 6 });
      }
    }
    function frame(t) {
      if (!running) return;
      const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t;
      cx.clearRect(0, 0, w, h);
      // zăpadă
      for (const f of flakes) {
        f.y += f.vy * dt; f.sw += dt * 0.8; const x = f.x + Math.sin(f.sw) * f.sa * (w / 1000);
        if (f.y > h + 5) Object.assign(f, newFlake(false));
        cx.globalAlpha = f.o; cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(x, f.y, f.r, 0, 6.283); cx.fill();
      }
      // luminițe care sclipesc în brad
      const s = w / W;
      if (!reduceMotion && Math.random() < (boost > 0 ? 0.9 : 0.12)) { const [x, y] = inTree(); twinkles.push({ x: x * s, y: y * s, life: 0, max: 0.9 + Math.random() * 0.8, r: (6 + Math.random() * 9) * s }); }
      boost = Math.max(0, boost - dt);
      twinkles = twinkles.filter(p => (p.life += dt) < p.max);
      for (const p of twinkles) {
        const k = Math.sin((p.life / p.max) * Math.PI);
        cx.globalAlpha = k; cx.fillStyle = '#fff6cf'; star(p.x, p.y, p.r * (0.6 + k * 0.6), p.life * 2);
      }
      // artificii
      sparks = sparks.filter(p => (p.life += dt) < p.max);
      for (const p of sparks) {
        p.vy += 420 * s * dt; p.vx *= 0.985; p.x += p.vx * dt; p.y += p.vy * dt;
        cx.globalAlpha = 1 - p.life / p.max; cx.fillStyle = p.c; star(p.x, p.y, p.r, p.rot + p.life * 6);
      }
      cx.globalAlpha = 1;
      requestAnimationFrame(frame);
    }
    new ResizeObserver(resize).observe(cv);
    document.addEventListener('visibilitychange', () => { running = !document.hidden; if (running) { last = performance.now(); requestAnimationFrame(frame); } });
    requestAnimationFrame(t => { last = t; frame(t); });
    return { burst, sparkle() { boost = 1.6; } };
  })();

  function confetti(n = 80, host) {
    if (reduceMotion) return;
    const parent = host || document.querySelector('dialog[open]') || document.body;
    const colors = ['#c8262d', '#f4c44e', '#14284c', '#2c9a5b', '#ffffff', '#3d6fd6'];
    for (let i = 0; i < n; i++) {
      const c = document.createElement('i');
      c.className = 'confetti';
      c.style.left = Math.random() * 100 + 'vw';
      c.style.background = colors[i % colors.length];
      c.style.setProperty('--t', 1.6 + Math.random() * 1.6 + 's');
      c.style.setProperty('--dx', (Math.random() * 2 - 1) * 120 + 'px');
      c.style.setProperty('--r', (Math.random() * 2 - 1) * 1080 + 'deg');
      c.style.animationDelay = Math.random() * 0.5 + 's';
      if (Math.random() < 0.4) { c.style.borderRadius = '50%'; c.style.width = c.style.height = '10px'; }
      parent.appendChild(c);
      setTimeout(() => c.remove(), 4000);
    }
  }

  // ───────────────────────── Elemente ─────────────────────────
  const stage = $('#stage');
  const dlgSetup = $('#dlgSetup'), dlgQ = $('#dlgQ'), dlgHelp = $('#dlgHelp'), dlgEnd = $('#dlgEnd');

  // butoanele „pictate” (Joc nou, Instrucțiuni, Sunet) folosesc chiar bucata lor din ilustrație
  $$('.art-btn').forEach(b => { const [a, c, d, e] = b.dataset.rect.split(',').map(Number); placeArt(b, a, c, d, e); });

  // globurile
  const baubleEls = SPOTS.map(([x, y, r], i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'bauble';
    placeArt(b, x - r, y - r, x + r, y + r);
    b.style.setProperty('--d', `${(-i * 1.37) % 7}s`);
    b.style.setProperty('--fs', ((r * 2) / W * 100 * 0.46).toFixed(2));
    b.addEventListener('click', () => openBauble(i));
    $('#baubles').appendChild(b);
    return b;
  });

  // indicatoarele de categorie
  const catEls = {};
  SIGN_KEYS.forEach(k => {
    const d = document.createElement('div');
    d.className = 'cat'; placeArt(d, ...CATS[k].rect, false);
    d.innerHTML = '<span class="badge"></span>';
    d.title = CATS[k].name;
    $('#cats').appendChild(d); catEls[k] = d;
  });

  // ───────────────────────── Spiridușul ─────────────────────────
  let bubbleTimer = 0;
  function say(text, ms = 3600) {
    const b = $('#bubble');
    b.textContent = text; b.classList.add('show');
    clearTimeout(bubbleTimer); bubbleTimer = setTimeout(() => b.classList.remove('show'), ms);
  }

  // ───────────────────────── Selecția întrebărilor ─────────────────────────
  const keyOf = q => q.q;
  /**
   * Alege până la 20 de provocări. Regula de aur: NICIODATĂ de la o clasă mai mare decât cea aleasă.
   * Întâi se folosesc provocările clasei alese, luate pe rând din fiecare categorie bifată; abia dacă nu
   * ajung, se completează cu provocări de la clasele mai mici (mai ușoare). Cele nefolosite recent au prioritate.
   */
  function pickQuestions(grade, cats) {
    const usedSet = new Set(used);
    const tiers = grade === 'mix' ? [null] : Array.from({ length: +grade + 1 }, (_, k) => +grade - k);
    const out = [];
    for (const g of tiers) {
      const queues = shuffle(cats).map(c => {
        const pool = BANK.filter(q => q.c === c && (g === null || q.g === g));
        return [...shuffle(pool.filter(q => !usedSet.has(keyOf(q)))), ...shuffle(pool.filter(q => usedSet.has(keyOf(q))))];
      });
      // pe rând, câte una din fiecare categorie, ca jocul să fie echilibrat
      while (out.length < ROUND && queues.some(q => q.length)) {
        for (const q of queues) { if (q.length && out.length < ROUND) out.push(q.shift()); }
      }
      if (out.length >= ROUND) break;
    }
    used = [...used.filter(k => !out.some(q => keyOf(q) === k)), ...out.map(keyOf)];
    return shuffle(out);
  }

  function newGame() {
    const cats = settings.cats.length ? settings.cats : [...CAT_KEYS];
    const qs = pickQuestions(settings.grade, cats);
    const n = Math.max(1, +settings.teams);
    game = {
      grade: settings.grade, cats,
      teams: Array.from({ length: n }, (_, i) => ({ name: (settings.names[i] || TEAMS[i].name).trim() || TEAMS[i].name, color: TEAMS[i].color, score: 0 })),
      items: qs.map(q => ({ q, res: null, pts: 0, team: null })),
      magic: Math.floor(Math.random() * qs.length),
      turn: 0, ended: false
    };
    persist();
    render(true);
  }

  // ───────────────────────── Afișare ─────────────────────────
  function render(fresh = false) {
    if (!game) return;
    baubleEls.forEach((b, i) => {
      const it = game.items[i];
      b.hidden = !it;
      if (!it) return;
      b.className = 'bauble';
      b.disabled = false;
      b.removeAttribute('data-mark');
      b.style.removeProperty('--ring');
      if (it.res) {
        b.classList.add('is-done', 'res-' + it.res);
        b.dataset.mark = it.res === 'win' ? '★' : it.res === 'half' ? '✓' : '❄';
        if (game.teams.length > 1 && it.team != null) b.style.setProperty('--ring', game.teams[it.team].color);
        b.setAttribute('aria-label', `Globul ${i + 1}: deschis – ${CATS[it.q.c].name}, ${pts(it.pts)}`);
        b.disabled = true;
      } else {
        b.setAttribute('aria-label', `Globul surpriză ${i + 1}`);
        if (fresh && !reduceMotion) { b.style.animation = 'none'; void b.offsetWidth; b.style.animation = ''; }
      }
    });
    const open = game.items.filter(it => it.res).length;
    $('#opened').textContent = open;
    $('#total').textContent = game.items.length;
    renderScore();
    SIGN_KEYS.forEach(k => {
      const el = catEls[k], all = game.items.filter(it => it.q.c === k), left = all.filter(it => !it.res).length;
      el.classList.toggle('off', !all.length);
      el.classList.toggle('done', all.length > 0 && left === 0);
      el.querySelector('.badge').textContent = left === 0 ? '✓' : left;
      el.title = `${CATS[k].name}: ${left} din ${all.length} globuri nedeschise`;
    });
    renderParchment();
  }

  function renderScore(bump = false, team = game.turn) {
    const t = game.teams[game.teams.length > 1 ? team : 0];
    const sc = $('#score');
    sc.textContent = t.score;
    sc.style.color = game.teams.length > 1 ? '#fff' : '';
    $('.pill-score .pill-label').innerHTML = game.teams.length > 1 ? `<span style="display:inline-block;width:.8em;height:.8em;border-radius:50%;background:${t.color};box-shadow:0 0 0 .12cqw #fff"></span> Puncte:` : 'Puncte:';
    if (bump) { sc.classList.remove('bump'); void sc.offsetWidth; sc.classList.add('bump'); }
  }

  function gradeLabel() { return game.grade === 'mix' ? 'Toate clasele' : GRADE_SHORT[+game.grade]; }

  function renderParchment() {
    const p = $('#parchment');
    if (game.teams.length > 1) {
      const cur = game.teams[game.turn];
      p.innerHTML = `<span class="p-grade">${esc(gradeLabel())}</span>
        <span class="p-turn">Este rândul:</span>
        <span class="p-team" style="--tc:${cur.color}">${esc(cur.name)}</span>
        <ul class="board">${game.teams.map((t, i) => `<li class="${i === game.turn ? 'cur' : ''}" style="--tc:${t.color}"><i></i><span>${esc(t.name)}</span><b>${t.score}</b></li>`).join('')}</ul>`;
    } else {
      p.innerHTML = `<span class="p-grade">${esc(gradeLabel())}</span>
        <p class="p-main">Alege un glob, descoperă <em>provocarea</em> și arată ce știi!</p>
        <p class="p-small">${logicLine()}✨ Un glob magic dublează punctele.</p>`;
    }
  }

  function logicLine() {
    const all = game.items.filter(it => it.q.c === 'log');
    if (!all.length) return '';
    return `🧩 Logică: ${all.filter(it => !it.res).length} din ${all.length} globuri<br>`;
  }

  function floater(text, x, y) {
    const f = document.createElement('div');
    f.className = 'floater'; f.textContent = text;
    f.style.left = px(x, W); f.style.top = px(y, H);
    stage.appendChild(f); setTimeout(() => f.remove(), 1400);
  }

  // ───────────────────────── Provocarea ─────────────────────────
  let cur = null; // { i, it, tries, done, timer, left }

  function openBauble(i) {
    if (!game || game.items[i].res || cur) return;
    Voice.stop();
    const b = baubleEls[i], [x, y] = SPOTS[i];
    b.classList.add('is-opening');
    Sound.play('open');
    FX.burst(x, y, 26, 0.6);
    const r = b.getBoundingClientRect();
    const card = $('#qCard');
    card.style.setProperty('--dx', `${r.left + r.width / 2 - innerWidth / 2}px`);
    card.style.setProperty('--dy', `${r.top + r.height / 2 - innerHeight / 2}px`);
    setTimeout(() => showQuestion(i), reduceMotion ? 0 : 380);
  }

  function showQuestion(i) {
    const it = game.items[i], q = it.q, cat = CATS[q.c], magic = i === game.magic;
    cur = { i, it, tries: 0, done: false, timer: 0, left: +settings.timer || 0, magic };
    SIGN_KEYS.forEach(k => catEls[k].classList.toggle('active', k === q.c));
    const card = $('#qCard');
    card.style.setProperty('--cc', cat.color);
    $('#qCat').textContent = `${cat.icon} ${cat.name}`;
    $('#qCat').style.setProperty('--cc', cat.color);
    $('#qGrade').textContent = GRADE_SHORT[q.g];
    $('#qMagic').hidden = !magic;
    const turn = $('#qTurn');
    if (game.teams.length > 1) {
      const t = game.teams[game.turn];
      turn.hidden = false; turn.style.setProperty('--tc', t.color);
      turn.innerHTML = `<i></i> Răspunde: ${esc(t.name)}`;
    } else turn.hidden = true;
    $('#qText').textContent = q.q;
    $('#qFeedback').textContent = ''; $('#qFeedback').className = 'q-feedback';
    const hint = $('#qHint'); hint.hidden = true; hint.innerHTML = `<b>💡 Indiciu:</b> ${esc(q.h || 'Gândește-te bine și răspunde cu încredere!')}`;
    $('#btnHint').hidden = false;

    const opts = $('#qOptions'); opts.innerHTML = '';
    if (q.o) {
      shuffle(q.o.map((text, k) => ({ text, ok: k === 0 }))).forEach((o, k) => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'opt-btn'; b.dataset.ok = o.ok ? '1' : '';
        b.innerHTML = `<span class="key"><span>${k + 1}</span></span><span>${esc(o.text)}</span>`;
        b.addEventListener('click', () => answer(b));
        opts.appendChild(b);
      });
      setActions([['Mai târziu', 'btn-ghost', postpone]]);
    } else {
      setActions([
        [`✅ Am reușit! +${magic ? 20 : 10}`, 'btn-ok', () => resolve('win', magic ? 20 : 10)],
        ['🌱 Încă exersăm', 'btn-ghost', () => resolve('miss', 0)],
        ['Mai târziu', 'btn-ghost', postpone]
      ]);
    }
    startTimer();
    dlgQ.showModal();
    if (magic) { setTimeout(() => { Sound.play('magic'); confetti(40, dlgQ); }, 300); }
    Voice.refresh();
    const first = opts.querySelector('button') || $('#qActions button');
    first?.focus({ preventScroll: true });
  }

  function setActions(list) {
    const box = $('#qActions'); box.innerHTML = '';
    list.forEach(([label, cls, fn]) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'btn ' + cls; b.textContent = label;
      b.addEventListener('click', fn); box.appendChild(b);
    });
  }

  function answer(btn) {
    if (!cur || cur.done || btn.disabled) return;
    if (btn.dataset.ok) {
      btn.classList.add('right');
      const base = cur.tries === 0 ? 10 : 5;
      resolve(cur.tries === 0 ? 'win' : 'half', cur.magic ? base * 2 : base);
      return;
    }
    cur.tries++;
    btn.classList.add('wrong'); btn.disabled = true;
    Sound.play('wrong');
    const left = $$('.opt-btn', $('#qOptions')).filter(b => !b.disabled);
    if (left.length <= 1 || cur.tries >= 2) { reveal(); resolve('miss', 0); return; }
    const fb = $('#qFeedback');
    fb.className = 'q-feedback meh';
    fb.textContent = pick(['Aproape! Mai încearcă o dată.', 'Hmm… mai gândește-te puțin!', 'Nu încă – mai ai o încercare!']);
    $('#qHint').hidden = false; $('#btnHint').hidden = true;
    say(pick(['Mai încearcă!', 'Aproape!', 'Poți! 💪']), 2200);
  }

  function reveal() {
    $$('.opt-btn', $('#qOptions')).forEach(b => { if (b.dataset.ok) b.classList.add('right'); });
  }

  function resolve(res, points) {
    if (!cur || cur.done) return;
    cur.done = true; stopTimer();
    const { it } = cur, q = it.q;
    it.res = res; it.pts = points; it.team = game.turn;
    game.teams[game.turn].score += points;
    $$('.opt-btn', $('#qOptions')).forEach(b => { b.disabled = true; if (!b.classList.contains('right') && !b.classList.contains('wrong')) b.classList.add('dim'); });
    const fb = $('#qFeedback');
    const expl = q.x ? `<small>${esc(q.x)}</small>` : '';
    if (res === 'win') {
      fb.className = 'q-feedback good';
      fb.innerHTML = `${pick(['Bravo!', 'Felicitări!', 'Excelent!', 'Super!'])} Ai câștigat ${pts(points)}! ⭐${expl}`;
      Sound.play('right'); confetti(cur.magic ? 120 : 70, dlgQ);
    } else if (res === 'half') {
      fb.className = 'q-feedback good';
      fb.innerHTML = `Corect din a doua încercare: ${pts(points)}! 👏${expl}`;
      Sound.play('half'); confetti(30, dlgQ);
    } else {
      fb.className = 'q-feedback meh';
      fb.innerHTML = q.o ? `Răspunsul corect este marcat cu verde. Data viitoare reușești! 💪${expl}` : 'Bravo pentru curaj! Exersăm și data viitoare. 🌱';
      if (!q.o) Sound.play('half');
    }
    $('#btnHint').hidden = true;
    setActions([['Continuă ➜', 'btn-primary', closeQuestion]]);
    $('#qActions button').focus({ preventScroll: true });
    persist();
  }

  function postpone() { // închide fără să consume globul
    if (!cur) return;
    const b = baubleEls[cur.i];
    stopTimer(); Voice.stop();
    cur = null; dlgQ.close();
    b.classList.remove('is-opening');
    SIGN_KEYS.forEach(k => catEls[k].classList.remove('active'));
    say('Bine, revenim mai târziu la acest glob! 😉', 2500);
  }

  function closeQuestion() {
    if (!cur) return;
    const { i, it } = cur, [x, y] = SPOTS[i];
    const magic = cur.magic;
    stopTimer(); Voice.stop();
    cur = null; dlgQ.close();
    SIGN_KEYS.forEach(k => catEls[k].classList.remove('active'));
    if (it.res === 'win' || it.res === 'half') { FX.burst(x, y, magic ? 70 : 40, magic ? 1.4 : 1); floater(`+${it.pts}`, x, y); }
    const answered = game.turn;
    if (game.teams.length > 1) game.turn = (game.turn + 1) % game.teams.length;
    render();
    renderScore(true, answered); // arată întâi scorul echipei care a răspuns, apoi pe al celei care urmează
    if (game.teams.length > 1) setTimeout(() => { if (!cur) renderScore(); }, 1600);
    const done = game.items.every(t => t.res);
    if (done) { game.ended = true; persist(); setTimeout(showEnd, 900); return; }
    persist();
    const msg = it.res === 'win' ? (magic ? pick(SAY.magic) : pick(SAY.right)) : it.res === 'half' ? pick(SAY.half) : pick(SAY.miss);
    say(game.teams.length > 1 ? `${msg} Urmează ${game.teams[game.turn].name}!` : msg);
    const next = baubleEls.find((b, k) => game.items[k] && !game.items[k].res);
    next?.focus({ preventScroll: true });
  }

  dlgQ.addEventListener('cancel', e => { e.preventDefault(); if (cur && cur.done) closeQuestion(); else postpone(); });
  dlgQ.addEventListener('close', () => { if (cur) { if (cur.done) closeQuestion(); else postpone(); } });

  // cronometru
  function startTimer() {
    const box = $('#qTimer'), ring = $('#qTimerRing'), txt = $('#qTimerText');
    const total = +settings.timer || 0;
    box.hidden = !total; box.classList.remove('warn');
    if (!total) return;
    const C = 119.4;
    cur.left = total; txt.textContent = total; ring.style.strokeDashoffset = 0;
    cur.timer = setInterval(() => {
      if (!cur) return;
      cur.left--;
      txt.textContent = Math.max(0, cur.left);
      ring.style.strokeDashoffset = C * (1 - cur.left / total);
      if (cur.left <= 5 && cur.left > 0) { box.classList.add('warn'); Sound.play('tick'); }
      if (cur.left <= 0) {
        stopTimer();
        if (cur.it.q.o) { reveal(); resolve('miss', 0); $('#qFeedback').insertAdjacentHTML('afterbegin', '⏰ Timpul a expirat! '); }
        else { const fb = $('#qFeedback'); fb.className = 'q-feedback meh'; fb.textContent = '⏰ Timpul a expirat! Cum a fost?'; }
      }
    }, 1000);
  }
  function stopTimer() { if (cur && cur.timer) { clearInterval(cur.timer); cur.timer = 0; } }

  $('#btnHint').addEventListener('click', () => { $('#qHint').hidden = false; $('#btnHint').hidden = true; Sound.play('tap'); });
  $('#btnSpeak').addEventListener('click', e => {
    if (!cur) return;
    const q = cur.it.q;
    const opts = q.o ? $$('.opt-btn', $('#qOptions')).map((b, k) => `Varianta ${k + 1}: ${b.textContent.slice(1).trim()}.`).join(' ') : '';
    Voice.speak(`${q.q} ${opts}`, e.currentTarget);
  });

  // ───────────────────────── Final ─────────────────────────
  function showEnd() {
    const total = game.teams.reduce((s, t) => s + t.score, 0);
    const max = game.items.reduce((s, _, i) => s + (i === game.magic ? 20 : 10), 0);
    const ratio = total / max;
    const stars = ratio >= 0.8 ? 3 : ratio >= 0.5 ? 2 : 1;
    $('#endStars').innerHTML = [0, 1, 2].map(k => `<span class="${k < stars ? '' : 'off'}">⭐</span>`).join('');
    const pod = $('#podium'); pod.innerHTML = '';
    let name;
    if (game.teams.length > 1) {
      const sorted = [...game.teams].sort((a, b) => b.score - a.score);
      const top = sorted.filter(t => t.score === sorted[0].score);
      $('#endTitle').textContent = top.length > 1 ? 'Egalitate! Toți sunteți campioni!' : `Câștigă ${sorted[0].name}! 🏆`;
      $('#endSummary').innerHTML = `Ați deschis toate cele ${game.items.length} ${de(game.items.length)}globuri și ați strâns împreună <b>${pts(total)}</b>.`;
      pod.innerHTML = sorted.map((t, k) => `<div class="p ${t.score === sorted[0].score ? 'first' : ''}" style="--tc:${t.color};animation-delay:${k * 0.15}s">${esc(t.name)}<b>${t.score}</b></div>`).join('');
      name = top.map(t => t.name).join(' și ');
    } else {
      $('#endTitle').textContent = stars === 3 ? 'Extraordinar! Ați descoperit toate surprizele!' : 'Bravo! Ați descoperit toate surprizele!';
      $('#endSummary').innerHTML = `Ați deschis toate cele ${game.items.length} ${de(game.items.length)}globuri și ați strâns <b>${pts(total)}</b> din ${max} posibile.`;
      name = game.grade === 'mix' ? 'Clasa noastră' : GRADES[+game.grade];
    }
    $('#breakdown').innerHTML = game.cats.map(c => {
      const all = game.items.filter(it => it.q.c === c), ok = all.filter(it => it.res === 'win' || it.res === 'half').length;
      return all.length ? `<span>${CATS[c].icon} ${CATS[c].name}: <b>${ok}/${all.length}</b></span>` : '';
    }).join('');
    $('#dipName').value = name;
    dlgEnd.showModal();
    Sound.play('fanfare'); confetti(160, dlgEnd);
    say('Ați fost minunați! 🎉', 6000);
    $('#btnDiploma').focus({ preventScroll: true });
  }

  $('#btnDiploma').addEventListener('click', () => {
    const total = game.teams.length > 1 ? Math.max(...game.teams.map(t => t.score)) : game.teams[0].score;
    $('#dipNameOut').textContent = $('#dipName').value.trim() || 'Clasa noastră';
    $('#dipText').textContent = `pentru curajul, curiozitatea și creativitatea dovedite în jocul „Brăduțul cu surprize”, descoperind cele ${game.items.length} ${de(game.items.length)}globuri și obținând ${pts(total)}.`;
    $('#dipStars').textContent = '⭐'.repeat($$('#endStars span:not(.off)').length);
    $('#dipDate').textContent = new Date().toLocaleDateString('ro-RO', { day: 'numeric', month: 'long', year: 'numeric' });
    window.print();
  });
  $('#btnAgain').addEventListener('click', () => { dlgEnd.close(); openSetup(); });
  $('#btnEndClose').addEventListener('click', () => dlgEnd.close());

  // ───────────────────────── Ecranul de start ─────────────────────────
  function buildCatChips() {
    $('#catChips').innerHTML = CAT_KEYS.map(k => `<label title="${CATS[k].name}"><input type="checkbox" name="cat" value="${k}" ${settings.cats.includes(k) ? 'checked' : ''}><span>${CATS[k].icon} ${CATS[k].name}</span></label>`).join('');
  }
  function buildTeamNames() {
    const n = +($('input[name=teams]:checked')?.value || 1);
    $('#teamNames').innerHTML = n > 1 ? TEAMS.slice(0, n).map((t, i) => `<label style="--tc:${t.color}"><i></i><input type="text" maxlength="24" data-i="${i}" value="${esc(settings.names[i] || t.name)}" aria-label="Numele echipei ${i + 1}"></label>`).join('') : '';
  }
  function openSetup() {
    $$('input[name=grade]').forEach(r => { r.checked = r.value === String(settings.grade); });
    $$('input[name=teams]').forEach(r => { r.checked = r.value === String(settings.teams); });
    $$('input[name=timer]').forEach(r => { r.checked = r.value === String(settings.timer); });
    buildCatChips(); buildTeamNames();
    $('#btnResume').hidden = !(game && !game.ended && game.items.some(it => !it.res));
    if (!dlgSetup.open) dlgSetup.showModal();
    $('#btnStart').focus({ preventScroll: true });
  }
  $('#teamChips').addEventListener('change', buildTeamNames);
  $('#btnOnlyLogic').addEventListener('click', () => {
    $$('input[name=cat]').forEach(i => { i.checked = i.value === 'log'; });
    Sound.play('tap');
  });
  $('#catChips').addEventListener('change', e => {
    const checked = $$('input[name=cat]:checked');
    if (!checked.length) e.target.checked = true; // cel puțin o categorie
  });
  $('#setupForm').addEventListener('submit', e => { e.preventDefault(); startFromForm(); });
  function startFromForm() {
    settings.grade = $('input[name=grade]:checked').value;
    settings.teams = +$('input[name=teams]:checked').value;
    settings.timer = +$('input[name=timer]:checked').value;
    settings.cats = $$('input[name=cat]:checked').map(i => i.value);
    $$('#teamNames input').forEach(inp => { settings.names[+inp.dataset.i] = inp.value.trim() || TEAMS[+inp.dataset.i].name; });
    Sound.unlock();
    if (dlgSetup.open) dlgSetup.close();
    newGame();
    Sound.play('jingle');
    FX.sparkle();
    setTimeout(() => say(game.teams.length > 1 ? `Începe ${game.teams[0].name}! Alegeți un glob! 🎄` : pick(SAY.hello), 4200), 300);
    if (settings.music) Sound.music(true);
  }
  $('#btnResume').addEventListener('click', () => { Sound.unlock(); dlgSetup.close(); render(); say('Continuăm de unde am rămas! 🎄'); if (settings.music) Sound.music(true); });
  // Esc pe ecranul de start: dacă nu există încă un joc, pornim unul cu setările afișate
  dlgSetup.addEventListener('close', () => { if (!game) startFromForm(); });

  // ───────────────────────── Comenzi ─────────────────────────
  $('#btnNew').addEventListener('click', () => { Sound.play('tap'); openSetup(); });
  $('#btnHelp').addEventListener('click', () => { Sound.play('tap'); dlgHelp.showModal(); });

  function setSound(on) {
    settings.sound = on; persist();
    $('#btnSound').setAttribute('aria-pressed', String(on));
    $('#btnSound .sr').textContent = on ? 'Sunet pornit' : 'Sunet oprit';
    if (on) { Sound.unlock(); Sound.play('tap'); }
    Sound.music(settings.music && on);
  }
  function setMusic(on) {
    settings.music = on; persist();
    $('#btnMusic').setAttribute('aria-pressed', String(on));
    if (on && !settings.sound) setSound(true);
    Sound.music(on);
    say(on ? '🎵 „O, brad frumos”… ' : 'Muzica s-a oprit.', 1800);
  }
  $('#btnSound').addEventListener('click', () => setSound(!settings.sound));
  $('#btnMusic').addEventListener('click', () => setMusic(!settings.music));

  const fsEl = document.documentElement;
  const canFull = !!(fsEl.requestFullscreen || fsEl.webkitRequestFullscreen);
  $('#btnFull').hidden = !canFull;
  function toggleFull() {
    if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else (fsEl.requestFullscreen || fsEl.webkitRequestFullscreen).call(fsEl).catch?.(() => {});
  }
  $('#btnFull').addEventListener('click', toggleFull);
  const onFs = () => document.documentElement.classList.toggle('is-full', !!(document.fullscreenElement || document.webkitFullscreenElement));
  document.addEventListener('fullscreenchange', onFs); document.addEventListener('webkitfullscreenchange', onFs);

  $('#elf').addEventListener('click', () => { Sound.play('jingle'); say(pick(SAY.idle)); FX.burst(300, 330, 16, 0.5); });
  $('#starTop').addEventListener('click', () => { Sound.play('magic'); FX.sparkle(); FX.burst(765, 55, 50, 1.2); say(pick(SAY.star)); });
  $('#logo').addEventListener('click', () => { Sound.play('half'); FX.burst(158, 131, 40, 1); say(pick(SAY.logo), 4200); });

  document.addEventListener('keydown', e => {
    if (e.target.matches('input[type=text]') || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (dlgQ.open && cur && !cur.done) {
      const idx = '123'.indexOf(k) >= 0 ? '123'.indexOf(k) : 'abc'.indexOf(k);
      const btns = $$('.opt-btn', $('#qOptions'));
      if (idx >= 0 && btns[idx]) { e.preventDefault(); answer(btns[idx]); return; }
    }
    if (k === 'f') { e.preventDefault(); toggleFull(); }
    else if (k === 'm') setMusic(!settings.music);
    else if (k === 's' && !dlgSetup.open) setSound(!settings.sound);
  });

  // primul gest al utilizatorului deblochează sunetul (regula browserelor)
  addEventListener('pointerdown', () => Sound.unlock(), { once: true });

  // ───────────────────────── Pornire ─────────────────────────
  $('#btnSound').setAttribute('aria-pressed', String(settings.sound));
  $('#btnMusic').setAttribute('aria-pressed', String(settings.music));
  if (game) render(); else { baubleEls.forEach(b => { b.className = 'bauble'; }); renderPlaceholder(); }
  function renderPlaceholder() {
    $('#parchment').innerHTML = '<p class="p-main">Alege un glob, descoperă <em>provocarea</em> și arată ce știi!</p>';
    SIGN_KEYS.forEach(k => { catEls[k].querySelector('.badge').textContent = '?'; });
  }
  openSetup();
})();
