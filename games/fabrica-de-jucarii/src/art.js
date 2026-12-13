/* =========================================================
   FABRICA DE JUCĂRII – ilustrații (SVG desenat în cod, fără fișiere externe)
   - scene():  atelierul fabricii; componentele se „pornesc” prin clase CSS:
               #c-gears (numere), #c-sign (cuvinte), #c-belt (istețime),
               #c-paint (creativ), #c-tree (descoperiri), .finale (final)
   - elf(key): cei cinci spiriduși, cu expresii (clasele m-idle, m-happy,
               m-think, m-sad, m-cheer)
   - santa():  Moș Crăciun
   - pictures: imaginile pentru puzzle-uri
   - bases:    fundalurile pentru sarcinile de construcție
   ========================================================= */
(() => {
  'use strict';

  // ───────── utilitare ─────────
  const f = n => Math.round(n * 10) / 10;
  /** Roată dințată: n dinți, rază exterioară r, adâncimea dintelui d */
  function gearPath(r, n, d) {
    const step = (Math.PI * 2) / n, pts = [];
    for (let i = 0; i < n; i++) {
      const a = i * step;
      [[r - d, 0], [r, 0.18], [r, 0.48], [r - d, 0.66]].forEach(([rr, k]) => {
        pts.push(`${f(Math.cos(a + k * step) * rr)},${f(Math.sin(a + k * step) * rr)}`);
      });
    }
    return `M${pts.join('L')}Z`;
  }
  /** Fereastră arcuită cu cer de noapte și ninsoare */
  function windowSvg(x, y, id) {
    const flakes = Array.from({ length: 26 }, (_, i) => {
      const cx = (i * 47) % 300 + 8, cy = (i * 83) % 250, r = 1.6 + (i % 3) * 0.9;
      return `<circle class="flake" style="--d:${(i % 7) * -1.1}s;--t:${5 + (i % 4)}s" cx="${cx}" cy="${cy}" r="${r}"/>`;
    }).join('');
    const arch = 'M0 260V110A150 110 0 0 1 300 110V260Z';
    return `<g transform="translate(${x},${y})">
      <clipPath id="clip-${id}"><path d="${arch}"/></clipPath>
      <g clip-path="url(#clip-${id})">
        <rect width="300" height="260" fill="url(#sky)"/>
        <circle cx="228" cy="66" r="22" fill="#fff4cf"/><circle cx="238" cy="60" r="20" fill="#24407a" opacity=".55"/>
        <path d="M0 200Q70 160 150 192T300 180V260H0Z" fill="#dfe9fb"/>
        <path d="M0 228Q90 196 180 222T300 214V260H0Z" fill="#f6faff"/>
        ${[[40, 196], [74, 186], [250, 190], [270, 200]].map(([px, py]) => `<path d="M${px} ${py - 38}l14 38h-28z" fill="#2b5a4f"/><path d="M${px} ${py - 38}l7 18h-14z" fill="#fff" opacity=".85"/>`).join('')}
        <g class="snowfall">${flakes}</g>
      </g>
      <path d="${arch}" fill="none" stroke="#7a4a24" stroke-width="16"/>
      <path d="${arch}" fill="none" stroke="#a8713c" stroke-width="5"/>
      <path d="M150 0V260M0 150H300" stroke="#7a4a24" stroke-width="9"/>
      <rect x="-18" y="254" width="336" height="18" rx="6" fill="#8a5a34"/>
      <path d="M-14 256q20-14 44-4q26-12 52 0q30-12 60 0q28-12 58 0q30-12 60 0q24-12 54 4z" fill="#fff"/>
    </g>`;
  }
  /** Ghirlanda de luminițe de sus (25 de becuri) */
  function garland() {
    let path = '', bulbs = '', k = 0;
    for (let s = 0; s < 5; s++) {
      const x0 = s * 320, x1 = x0 + 320, cx = x0 + 160, cy = 62;
      path += `M${x0} 14Q${cx} ${cy + 40} ${x1} 14`;
      for (let j = 1; j <= 5; j++) {
        const t = j / 6, x = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t * t * x1, yy = (1 - t) ** 2 * 14 + 2 * (1 - t) * t * (cy + 40) + t * t * 14;
        bulbs += `<g class="bulb b${k % 5}" style="--i:${k}"><rect x="${f(x - 4)}" y="${f(yy - 2)}" width="8" height="7" rx="2" fill="#4b4b4b"/><ellipse class="glass" cx="${f(x)}" cy="${f(yy + 12)}" rx="7" ry="10"/></g>`;
        k++;
      }
    }
    return `<g id="c-lights"><path d="${path}" fill="none" stroke="#2d3b2a" stroke-width="3"/>${bulbs}</g>`;
  }
  /** Cutie de cadou */
  function giftBox(x, y, w, h, c1, c2, ribbon) {
    return `<g transform="translate(${x},${y})">
      <rect width="${w}" height="${h}" rx="4" fill="${c1}"/><rect width="${w}" height="${f(h * 0.25)}" rx="4" fill="${c2}"/>
      <rect x="${f(w / 2 - 5)}" width="10" height="${h}" fill="${ribbon}"/>
      <path d="M${f(w / 2)} 0c-14-16-30-4-16 4zM${f(w / 2)} 0c14-16 30-4 16 4z" fill="${ribbon}"/>
    </g>`;
  }

  // ───────── scena principală ─────────
  function scene() {
    const planks = Array.from({ length: 21 }, (_, i) => `<path d="M${i * 80} 0V520" stroke="#00000022" stroke-width="3"/>`).join('');
    const rollers = Array.from({ length: 25 }, (_, i) => `<g transform="translate(${70 + i * 60},586)"><g class="roller"><circle r="13" fill="#7b8088"/><path d="M-11 0H11M0 -11V11" stroke="#454a52" stroke-width="3"/></g></g>`).join('');
    const beltItems = ['🧸', '🚂', '🎁', '🪀', '🤖', '🪁', '🎲', '🚗', '🎁', '🧩', '⚽', '🛷'];
    const beltRow = beltItems.map((e, i) => `<text x="${i * 140}" y="0" font-size="46" text-anchor="middle">${e}</text>`).join('');
    const ornaments = [[0, 120, '#e8453c'], [-50, 200, '#ffd25a'], [46, 210, '#3d7be0'], [-80, 290, '#3d7be0'], [10, 280, '#e8453c'], [84, 300, '#ffd25a'], [-40, 360, '#ffd25a'], [56, 370, '#e8453c'], [-100, 400, '#e8453c'], [110, 410, '#3d7be0']]
      .map(([x, y, c], i) => `<circle class="orn" style="--i:${i}" cx="${x}" cy="${y}" r="13" fill="${c}"/><circle cx="${x - 4}" cy="${y - 4}" r="4" fill="#fff" opacity=".6"/>`).join('');
    const treeLights = Array.from({ length: 16 }, (_, i) => {
      const y = 100 + i * 20, half = 20 + i * 7.5, x = (i % 2 ? 1 : -1) * (half - 12) * (i % 4 < 2 ? 0.4 : 0.85);
      return `<circle class="tl" style="--i:${i}" cx="${f(x)}" cy="${y + 10}" r="5"/>`;
    }).join('');
    const gifts = [
      giftBox(-150, 452, 70, 56, '#d8333b', '#b42730', '#ffd25a'),
      giftBox(-70, 470, 56, 38, '#3d7be0', '#2d5fb3', '#fff'),
      giftBox(-6, 440, 80, 68, '#2f9a5c', '#237a48', '#e8453c'),
      giftBox(84, 462, 60, 46, '#ffd25a', '#e8b53a', '#d8333b'),
      giftBox(150, 476, 50, 32, '#8a55c7', '#6c3fa3', '#ffd25a')
    ].map((g, i) => `<g class="gift g${i}">${g}</g>`).join('');
    const shelfSlots = [];
    for (let r = 0; r < 2; r++) for (let c = 0; c < 6; c++) shelfSlots.push(`<text class="shelf-toy" id="slot-${r * 6 + c}" x="${92 + c * 52}" y="${r ? 466 : 384}" font-size="38" text-anchor="middle"></text>`);

    return `<svg class="scene-svg" viewBox="0 0 1600 640" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6e3026"/><stop offset="1" stop-color="#3b1916"/></linearGradient>
      <radialGradient id="warm" cx=".5" cy=".42" r=".62"><stop offset="0" stop-color="#ffcf7a" stop-opacity=".45"/><stop offset="1" stop-color="#ffcf7a" stop-opacity="0"/></radialGradient>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0f2147"/><stop offset="1" stop-color="#36599b"/></linearGradient>
      <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9a6a3e"/><stop offset="1" stop-color="#5b3820"/></linearGradient>
      <linearGradient id="red" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ee5a45"/><stop offset="1" stop-color="#a42b22"/></linearGradient>
      <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe597"/><stop offset="1" stop-color="#d4951c"/></linearGradient>
      <linearGradient id="teal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#45b3a8"/><stop offset="1" stop-color="#22766e"/></linearGradient>
      <linearGradient id="treeG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3bab6b"/><stop offset="1" stop-color="#1b6b43"/></linearGradient>
      <linearGradient id="wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b07a45"/><stop offset="1" stop-color="#7a4f2a"/></linearGradient>
      <filter id="shadow" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="8" stdDeviation="8" flood-color="#000" flood-opacity=".35"/></filter>
      <filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    </defs>

    <rect width="1600" height="640" fill="url(#wall)"/>
    ${planks}
    <rect width="1600" height="640" fill="url(#warm)"/>

    ${windowSvg(64, 70, 'wl')}
    ${windowSvg(1236, 70, 'wr')}

    <!-- rafturile cu jucăriile câștigate -->
    <g filter="url(#shadow)">
      <rect x="50" y="392" width="340" height="14" rx="4" fill="url(#wood)"/>
      <rect x="50" y="474" width="340" height="14" rx="4" fill="url(#wood)"/>
      <path d="M70 406l18 16v-16zM370 406l-18 16v-16zM70 488l18 16v-16zM370 488l-18 16v-16z" fill="#7a4f2a"/>
    </g>
    <g id="shelf">${shelfSlots.join('')}</g>

    ${garland()}

    <!-- firma luminoasă (Atelierul cuvintelor) -->
    <g id="c-sign" transform="translate(800,92)">
      <path d="M-200 -72L-230 -100M200 -72L230 -100" stroke="#3a2a1a" stroke-width="4"/>
      <rect x="-262" y="-72" width="524" height="74" rx="20" fill="#4a2416" stroke="url(#gold)" stroke-width="6" filter="url(#shadow)"/>
      ${Array.from({ length: 18 }, (_, i) => `<circle class="sign-bulb" style="--i:${i}" cx="${-240 + i * 28.2}" cy="-62" r="4"/>`).join('')}
      <text class="sign-text" x="0" y="-22" text-anchor="middle">FABRICA DE JUCĂRII</text>
    </g>

    <!-- mașinăria de daruri (Atelierul numerelor) -->
    <g id="c-gears" transform="translate(600,130)">
      <g transform="translate(20,70)"><g class="gear gear-big"><path d="${gearPath(64, 12, 14)}" fill="url(#gold)" stroke="#a86d0c" stroke-width="3"/><circle r="18" fill="#a86d0c"/><circle r="8" fill="#ffe597"/></g></g>
      <g transform="translate(104,24)"><g class="gear gear-small"><path d="${gearPath(38, 9, 10)}" fill="#c9d3dc" stroke="#7d8a96" stroke-width="3"/><circle r="10" fill="#7d8a96"/></g></g>
      <g transform="translate(386,80)"><g class="gear gear-right"><path d="${gearPath(46, 10, 12)}" fill="url(#gold)" stroke="#a86d0c" stroke-width="3"/><circle r="12" fill="#a86d0c"/></g></g>
      <path d="M140 60h120l-24 44h-72z" fill="url(#gold)" stroke="#a86d0c" stroke-width="3"/>
      <rect x="0" y="100" width="400" height="290" rx="38" fill="url(#red)" filter="url(#shadow)"/>
      <rect x="0" y="100" width="400" height="30" rx="15" fill="#ffffff22"/>
      <rect x="30" y="140" width="340" height="122" rx="22" fill="#3a1d18"/>
      <rect x="120" y="154" width="160" height="70" rx="12" fill="#0f2b2a" stroke="#62d1c3" stroke-width="3"/>
      <text id="counter" x="200" y="203" text-anchor="middle" class="counter">0</text>
      <text x="200" y="248" text-anchor="middle" class="plate">JUCĂRII GATA</text>
      <g transform="translate(70,200)"><circle r="28" fill="#f7efe0" stroke="#a86d0c" stroke-width="4"/><path class="needle" d="M0 0L0-20" stroke="#c8262d" stroke-width="4" stroke-linecap="round"/><circle r="4" fill="#333"/></g>
      <g transform="translate(330,200)"><circle r="28" fill="#f7efe0" stroke="#a86d0c" stroke-width="4"/><path class="needle n2" d="M0 0L14-14" stroke="#1f4e9c" stroke-width="4" stroke-linecap="round"/><circle r="4" fill="#333"/></g>
      ${['#ffd25a', '#4fd18b', '#4aa3ff', '#ff6b6b', '#c38bff'].map((c, i) => `<circle class="btn-led" style="--i:${i}" cx="${110 + i * 45}" cy="292" r="12" fill="${c}"/>`).join('')}
      <rect x="60" y="318" width="280" height="30" rx="10" fill="url(#gold)"/>
      <text x="200" y="339" text-anchor="middle" class="plate dark">MAȘINĂRIA DE DARURI</text>
      <path d="M150 390h100l-14 40h-72z" fill="#5a2a22"/>
      <path d="M-40 250h40M400 250h40" stroke="#9aa6b2" stroke-width="16" stroke-linecap="round"/>
    </g>

    <!-- mașina de pictat (Atelierul creativ) -->
    <g id="c-paint" transform="translate(1056,266)">
      <rect x="0" y="40" width="150" height="214" rx="26" fill="url(#teal)" filter="url(#shadow)"/>
      ${[['#e8453c', 14], ['#ffd25a', 56], ['#3d7be0', 98]].map(([c, x]) => `<g transform="translate(${x},0)"><rect width="38" height="44" rx="6" fill="#dfe6ee"/><rect y="0" width="38" height="14" rx="6" fill="${c}"/><path d="M6 14q6 16 0 24" stroke="${c}" stroke-width="6" fill="none" stroke-linecap="round"/></g>`).join('')}
      <rect x="18" y="80" width="114" height="60" rx="12" fill="#0f3b37"/>
      <path class="rainbow" d="M32 128a43 43 0 0 1 86 0" fill="none" stroke-width="7" stroke="#ff6b6b"/>
      <path class="rainbow" d="M42 128a33 33 0 0 1 66 0" fill="none" stroke-width="7" stroke="#ffd25a"/>
      <path class="rainbow" d="M52 128a23 23 0 0 1 46 0" fill="none" stroke-width="7" stroke="#4aa3ff"/>
      <path d="M-10 190h-30v-24" stroke="#9aa6b2" stroke-width="10" fill="none" stroke-linecap="round"/>
      <g class="spray">${[0, 1, 2, 3, 4, 5].map(i => `<circle style="--i:${i}" cx="-40" cy="160" r="${5 + (i % 3) * 2}" fill="${['#ff6b6b', '#ffd25a', '#4aa3ff', '#4fd18b', '#c38bff', '#ff9f43'][i]}"/>`).join('')}</g>
      <text x="75" y="186" text-anchor="middle" class="plate">ATELIER</text><text x="75" y="210" text-anchor="middle" class="plate">CREATIV</text>
    </g>

    <!-- bradul (Atelierul descoperirilor) -->
    <g id="c-tree" transform="translate(1390,70)"><g class="tree-sway">
      <path d="M0 40L-90 200H90Z" fill="url(#treeG)"/><path d="M0 120L-120 300H120Z" fill="url(#treeG)"/><path d="M0 210L-150 420H150Z" fill="url(#treeG)"/>
      <path d="M-90 200q20 10 40 0q20 10 40 0q20 10 40 0q20 10 50 0M-120 300q24 12 48 0q24 12 48 0q24 12 48 0q24 12 48 0q24 12 48 0M-150 420q30 12 60 0q30 12 60 0q30 12 60 0q30 12 60 0q30 12 60 0" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".85"/>
      <rect x="-20" y="420" width="40" height="44" fill="#6b4226"/>
      ${ornaments}
      <g class="tree-lights">${treeLights}</g>
      <path class="tree-star" d="M0 2l10 22 24 3-18 16 5 24-21-12-21 12 5-24-18-16 24-3z" fill="url(#gold)" stroke="#a86d0c" stroke-width="2"/>
    </g></g>

    <!-- podeaua și banda transportoare (Atelierul istețimii) -->
    <rect y="520" width="1600" height="120" fill="url(#floor)"/>
    ${Array.from({ length: 12 }, (_, i) => `<path d="M${i * 140} 520L${i * 140 - 60} 640" stroke="#00000020" stroke-width="3"/>`).join('')}
    <g id="c-gifts" transform="translate(1390,0)">${gifts}</g>
    <g id="c-belt">
      <rect x="40" y="560" width="1520" height="52" rx="26" fill="#2c3038"/>
      <path class="belt-line" d="M60 566H1540" stroke="#5c636e" stroke-width="4" stroke-dasharray="26 18"/>
      ${rollers}
      <g transform="translate(90,556)"><g class="belt-items"><g class="belt-row">${beltRow}</g><g class="belt-row" transform="translate(1680,0)">${beltRow}</g></g></g>
    </g>
    </svg>`;
  }

  // ───────── spiridușii ─────────
  const ELF_LOOK = {
    num: { tunic: '#2f6fb5', dark: '#1f4f86', hat: '#d8333b', hair: '#7a4a24', skin: '#f6c9a5' },
    cuv: { tunic: '#d8433d', dark: '#a52b27', hat: '#2f9a5c', hair: '#e3b04b', skin: '#f2c09a' },
    ist: { tunic: '#e39b2b', dark: '#b8741a', hat: '#2f6fb5', hair: '#c4552b', skin: '#e9b48f' },
    cre: { tunic: '#8a55c7', dark: '#6a3ba3', hat: '#e8453c', hair: '#2d2420', skin: '#dba67f' },
    des: { tunic: '#2f9a5c', dark: '#1f7343', hat: '#8b5a2b', hair: '#9b4a2a', skin: '#f5cfb0' }
  };
  function accessory(key) {
    switch (key) {
      case 'num': return `<g class="acc"><circle cx="68" cy="80" r="10" fill="#ffffff55" stroke="#2b2b3a" stroke-width="3"/><circle cx="92" cy="80" r="10" fill="#ffffff55" stroke="#2b2b3a" stroke-width="3"/><path d="M78 80h4" stroke="#2b2b3a" stroke-width="3"/>
        <g transform="translate(118,58) rotate(30)"><rect width="7" height="30" rx="2" fill="#ffd25a"/><path d="M0 30l3.5 8 3.5-8z" fill="#f5cfb0"/></g></g>`;
      case 'cuv': return `<g class="acc"><path d="M52 108q28 14 56 0l2 10q-30 14-60 0z" fill="#ffd25a"/><path d="M98 114l10 22-10 2-6-20z" fill="#ffd25a"/>
        <g class="prop" transform="translate(112,132)"><rect x="-2" y="-2" width="30" height="24" rx="3" fill="#1f4e9c"/><path d="M13 -2v24" stroke="#fff" stroke-width="2"/><rect x="2" y="2" width="9" height="16" fill="#fff"/><rect x="15" y="2" width="9" height="16" fill="#fff"/></g></g>`;
      case 'ist': return `<g class="acc"><g transform="translate(80,46)"><rect x="-28" y="-6" width="56" height="10" rx="5" fill="#3a3a3a"/><circle cx="-14" cy="-1" r="9" fill="#7fd4ff" stroke="#3a3a3a" stroke-width="3"/><circle cx="14" cy="-1" r="9" fill="#7fd4ff" stroke="#3a3a3a" stroke-width="3"/></g>
        <g class="prop" transform="translate(116,128) rotate(-30)"><rect width="8" height="34" rx="3" fill="#9aa6b2"/><path d="M-6 0a10 10 0 0 1 20 0h-5v6h-10v-6z" fill="#9aa6b2"/></g></g>`;
      case 'cre': return `<g class="acc"><circle cx="64" cy="96" r="4" fill="#4aa3ff"/><circle cx="98" cy="98" r="3" fill="#ffd25a"/>
        <g class="prop" transform="translate(104,130)"><path d="M0 10q0-14 18-14t18 12q0 8-8 8h-6q-4 0-4 4t-6 4q-12 0-12-14z" fill="#f3dfb8" stroke="#b8945b" stroke-width="2"/><circle cx="10" cy="4" r="3.5" fill="#e8453c"/><circle cx="20" cy="1" r="3.5" fill="#ffd25a"/><circle cx="28" cy="7" r="3.5" fill="#3d7be0"/><circle cx="12" cy="14" r="3.5" fill="#2f9a5c"/></g></g>`;
      case 'des': return `<g class="acc"><path d="M58 50q-8-14 4-18q2 10-4 18zM100 48q10-12-2-18q-4 10 2 18z" fill="#4fd18b"/>
        <g class="prop" transform="translate(112,124)"><circle cx="12" cy="10" r="11" fill="#cdeffd88" stroke="#6b4226" stroke-width="4"/><path d="M20 18l12 12" stroke="#6b4226" stroke-width="6" stroke-linecap="round"/></g></g>`;
    }
    return '';
  }
  function elf(key, opts = {}) {
    const c = ELF_LOOK[key];
    const id = `${key}-${Math.random().toString(36).slice(2, 7)}`;
    return `<svg class="elf-svg m-idle ${opts.cls || ''}" data-elf="${key}" viewBox="0 0 160 210" aria-hidden="true" focusable="false">
      <defs><radialGradient id="sk-${id}" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#fff2e6"/><stop offset=".35" stop-color="${c.skin}"/><stop offset="1" stop-color="${c.skin}"/></radialGradient></defs>
      <ellipse cx="80" cy="204" rx="40" ry="6" fill="#00000030"/>
      <g class="elf-body">
        <path d="M66 170q-2 18-4 26h14q2-12 4-26zM84 170q2 18 4 26h14q-2-12-4-26z" fill="#2b2b3a"/>
        <path class="shoe" d="M62 194q-22 4-24-10q8 6 14 3h14l1 7zM98 194q22 4 24-10q-8 6-14 3h-14l-1 7z" fill="${c.dark}"/>
        <circle cx="38" cy="184" r="3.5" fill="#ffd25a"/><circle cx="122" cy="184" r="3.5" fill="#ffd25a"/>
        <g class="arm arm-l"><path d="M54 120q-20 14-22 38" stroke="${c.tunic}" stroke-width="15" stroke-linecap="round" fill="none"/><circle cx="32" cy="160" r="8" fill="${c.skin}"/></g>
        <g class="arm arm-r"><path d="M106 120q20 14 22 38" stroke="${c.tunic}" stroke-width="15" stroke-linecap="round" fill="none"/><circle cx="128" cy="160" r="8" fill="${c.skin}"/></g>
        <path d="M52 114Q80 102 108 114L122 172Q80 184 38 172Z" fill="${c.tunic}"/>
        <path d="M38 172l9 9 9-8 8 9 8-9 8 9 8-9 8 9 8-9 8 8 9-9" fill="${c.tunic}" stroke="${c.dark}" stroke-width="3" stroke-linejoin="round"/>
        <rect x="45" y="142" width="70" height="11" rx="3" fill="#3a2a1a"/><rect x="73" y="140" width="14" height="15" rx="3" fill="none" stroke="#ffd25a" stroke-width="3"/>
        <path d="M60 112q20 14 40 0" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>
        <g class="head">
          <path d="M52 78L28 62l26 30zM108 78l24-16-26 30z" fill="${c.skin}" stroke="#00000022" stroke-width="1"/>
          <circle cx="80" cy="82" r="31" fill="url(#sk-${id})"/>
          <path d="M52 66q6-18 28-18t28 18q-14-8-28-6t-28 6z" fill="${c.hair}"/>
          <g class="hat"><path d="M48 62Q56 18 92 8Q132 2 138 34Q118 20 104 30Q112 50 112 62Z" fill="${c.hat}"/><rect x="44" y="56" width="72" height="14" rx="7" fill="#fff"/><circle class="pompom" cx="138" cy="36" r="9" fill="#fff"/></g>
          <g class="brows"><path class="b-n" d="M64 68q6-4 12 0M84 68q6-4 12 0" stroke="#5a3a22" stroke-width="3" fill="none" stroke-linecap="round"/><path class="b-w" d="M64 66q6 2 12-2M84 64q6 4 12 2" stroke="#5a3a22" stroke-width="3" fill="none" stroke-linecap="round"/></g>
          <g class="eyes-open"><ellipse cx="70" cy="80" rx="6" ry="7" fill="#fff"/><ellipse cx="90" cy="80" rx="6" ry="7" fill="#fff"/><g class="pupils"><circle cx="71" cy="81" r="3.6" fill="#2b2b3a"/><circle cx="91" cy="81" r="3.6" fill="#2b2b3a"/><circle cx="72.5" cy="79.5" r="1.2" fill="#fff"/><circle cx="92.5" cy="79.5" r="1.2" fill="#fff"/></g></g>
          <g class="eyes-happy"><path d="M64 82q6-8 12 0M84 82q6-8 12 0" stroke="#2b2b3a" stroke-width="3.5" fill="none" stroke-linecap="round"/></g>
          <circle cx="62" cy="94" r="6" fill="#ff8a8a" opacity=".45"/><circle cx="98" cy="94" r="6" fill="#ff8a8a" opacity=".45"/>
          <path d="M78 86q2 6 4 0" stroke="#c98b6b" stroke-width="2.5" fill="none" stroke-linecap="round"/>
          <path class="mo mo-smile" d="M70 97q10 9 20 0" stroke="#7a2e2e" stroke-width="3.5" fill="none" stroke-linecap="round"/>
          <path class="mo mo-big" d="M68 95q12 18 24 0z" fill="#7a2e2e"/>
          <ellipse class="mo mo-o" cx="80" cy="99" rx="4.5" ry="5.5" fill="#7a2e2e"/>
          <path class="mo mo-soft" d="M72 100q8-4 16 0" stroke="#7a2e2e" stroke-width="3.5" fill="none" stroke-linecap="round"/>
          ${accessory(key)}
        </g>
      </g>
    </svg>`;
  }

  // ───────── Moș Crăciun ─────────
  function santa() {
    return `<svg class="santa-svg" viewBox="0 0 220 250" aria-hidden="true" focusable="false">
      <ellipse cx="110" cy="244" rx="70" ry="6" fill="#00000030"/>
      <path d="M40 250Q40 150 110 150T180 250Z" fill="#c8262d"/>
      <path d="M100 150h20v100h-20z" fill="#fff"/>
      <rect x="40" y="206" width="140" height="18" fill="#2b2b2b"/><rect x="96" y="202" width="28" height="26" rx="4" fill="none" stroke="#ffd25a" stroke-width="5"/>
      <g class="wave-arm"><path d="M168 176q28-14 30-50" stroke="#c8262d" stroke-width="24" stroke-linecap="round" fill="none"/><circle cx="198" cy="118" r="15" fill="#2f9a5c"/><path d="M182 160h22" stroke="#fff" stroke-width="8" stroke-linecap="round"/></g>
      <path d="M52 176q-20 10-20 50" stroke="#c8262d" stroke-width="24" stroke-linecap="round" fill="none"/><circle cx="32" cy="230" r="14" fill="#2f9a5c"/>
      <circle cx="110" cy="96" r="44" fill="#f6c9a5"/>
      <path d="M62 100q-6 70 48 84q54-14 48-84q-10 20-48 22q-38-2-48-22z" fill="#fff"/>
      <path d="M80 112q14-10 30 0q16-10 30 0q-6 10-30 4q-24 6-30-4z" fill="#f3f3f3" stroke="#ddd"/>
      <circle cx="110" cy="104" r="9" fill="#f29b8f"/>
      <path d="M90 90q6-7 12 0M118 90q6-7 12 0" stroke="#2b2b3a" stroke-width="4" fill="none" stroke-linecap="round"/>
      <circle cx="84" cy="104" r="8" fill="#ff8a8a" opacity=".5"/><circle cx="136" cy="104" r="8" fill="#ff8a8a" opacity=".5"/>
      <path d="M88 82q8-6 16-2M116 80q8-4 16 2" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round"/>
      <path d="M64 70Q80 18 132 26Q170 34 178 78Q160 60 150 66Q140 54 64 70Z" fill="#c8262d"/>
      <rect x="58" y="62" width="104" height="20" rx="10" fill="#fff"/><circle cx="178" cy="80" r="12" fill="#fff"/>
    </svg>`;
  }

  // ───────── imagini pentru puzzle (300 × 300) ─────────
  const bgCard = (c1, c2) => `<defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect width="300" height="300" fill="url(#bg)"/>`;
  const dots = Array.from({ length: 14 }, (_, i) => `<circle cx="${(i * 67) % 290 + 5}" cy="${(i * 41) % 120 + 10}" r="${2 + (i % 3)}" fill="#fff" opacity=".8"/>`).join('');
  const pictures = {
    tren: { name: 'trenulețul', svg: `${bgCard('#bfe3ff', '#e9f6ff')}${dots}<rect y="236" width="300" height="64" fill="#7cc26b"/><path d="M0 236h300" stroke="#5a9a4c" stroke-width="6"/>
      <rect x="10" y="226" width="280" height="10" fill="#6b4226"/>
      <rect x="160" y="120" width="120" height="96" rx="12" fill="#d8333b"/><rect x="186" y="80" width="60" height="50" rx="8" fill="#b42730"/><rect x="196" y="92" width="40" height="28" rx="4" fill="#bfe3ff"/>
      <rect x="150" y="70" width="30" height="56" rx="6" fill="#2b2b3a"/><circle cx="160" cy="50" r="16" fill="#fff" opacity=".8"/><circle cx="140" cy="30" r="12" fill="#fff" opacity=".6"/>
      <rect x="30" y="140" width="116" height="76" rx="10" fill="#3d7be0"/><rect x="44" y="152" width="34" height="28" rx="4" fill="#fff"/><rect x="96" y="152" width="34" height="28" rx="4" fill="#fff"/>
      <circle cx="62" cy="222" r="18" fill="#2b2b3a"/><circle cx="116" cy="222" r="18" fill="#2b2b3a"/><circle cx="190" cy="222" r="20" fill="#2b2b3a"/><circle cx="250" cy="222" r="20" fill="#2b2b3a"/>
      <circle cx="62" cy="222" r="7" fill="#ffd25a"/><circle cx="116" cy="222" r="7" fill="#ffd25a"/><circle cx="190" cy="222" r="8" fill="#ffd25a"/><circle cx="250" cy="222" r="8" fill="#ffd25a"/>` },
    urs: { name: 'ursulețul', svg: `${bgCard('#ffe6c7', '#fff6e8')}<circle cx="80" cy="70" r="34" fill="#a5642f"/><circle cx="220" cy="70" r="34" fill="#a5642f"/><circle cx="80" cy="70" r="18" fill="#e7b07a"/><circle cx="220" cy="70" r="18" fill="#e7b07a"/>
      <ellipse cx="150" cy="240" rx="90" ry="70" fill="#a5642f"/><ellipse cx="150" cy="250" rx="52" ry="44" fill="#e7b07a"/>
      <circle cx="150" cy="128" r="84" fill="#b8723a"/><ellipse cx="150" cy="160" rx="40" ry="30" fill="#e7b07a"/>
      <circle cx="118" cy="118" r="10" fill="#2b2b3a"/><circle cx="182" cy="118" r="10" fill="#2b2b3a"/><circle cx="121" cy="115" r="3" fill="#fff"/><circle cx="185" cy="115" r="3" fill="#fff"/>
      <ellipse cx="150" cy="148" rx="14" ry="10" fill="#2b2b3a"/><path d="M136 168q14 12 28 0" stroke="#2b2b3a" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M110 214l40 16 40-16v32l-40-16-40 16z" fill="#d8333b"/><circle cx="150" cy="230" r="10" fill="#b42730"/>` },
    racheta: { name: 'racheta', svg: `${bgCard('#1b2b5e', '#3b4f9a')}${dots}${dots.replace(/cy="(\d+)"/g, (m, y) => `cy="${+y + 150}"`)}<circle cx="250" cy="60" r="26" fill="#ffd25a"/>
      <path d="M150 30q50 50 40 170h-80q-10-120 40-170z" fill="#f2f5fa"/><path d="M150 30q22 22 32 60h-64q10-38 32-60z" fill="#d8333b"/>
      <circle cx="150" cy="128" r="22" fill="#3d7be0" stroke="#9aa6b2" stroke-width="6"/><circle cx="144" cy="122" r="6" fill="#fff" opacity=".7"/>
      <path d="M110 160l-34 50 38-10zM190 160l34 50-38-10z" fill="#d8333b"/><rect x="128" y="200" width="44" height="16" rx="4" fill="#9aa6b2"/>
      <path d="M132 216q18 70 36 0z" fill="#ff9f43"/><path d="M140 216q10 40 20 0z" fill="#ffd25a"/>` },
    brad: { name: 'brăduțul', svg: `${bgCard('#20345f', '#3d5b94')}${dots}<rect y="250" width="300" height="50" fill="#eef4ff"/>
      <path d="M150 40l-60 90h120zM150 90l-80 110h160zM150 150l-100 110h200z" fill="#2f9a5c"/><rect x="134" y="250" width="32" height="30" fill="#6b4226"/>
      <path d="M150 18l8 18 20 2-15 13 4 19-17-10-17 10 4-19-15-13 20-2z" fill="#ffd25a"/>
      ${[[120, 120, '#e8453c'], [176, 130, '#ffd25a'], [104, 190, '#3d7be0'], [190, 196, '#e8453c'], [150, 170, '#ffd25a'], [90, 240, '#ffd25a'], [210, 240, '#3d7be0'], [150, 230, '#e8453c']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="10" fill="${c}"/>`).join('')}` },
    om: { name: 'omul de zăpadă', svg: `${bgCard('#9fd0ff', '#e3f2ff')}${dots}<rect y="240" width="300" height="60" fill="#fff"/>
      <circle cx="150" cy="220" r="62" fill="#fff" stroke="#cfe2f5" stroke-width="4"/><circle cx="150" cy="128" r="46" fill="#fff" stroke="#cfe2f5" stroke-width="4"/>
      <circle cx="134" cy="120" r="6" fill="#2b2b3a"/><circle cx="166" cy="120" r="6" fill="#2b2b3a"/><path d="M150 132l34 8-34 6z" fill="#ff8a1f"/>
      <rect x="112" y="58" width="76" height="12" rx="4" fill="#2b2b3a"/><rect x="124" y="20" width="52" height="44" rx="6" fill="#2b2b3a"/><rect x="124" y="50" width="52" height="8" fill="#d8333b"/>
      <path d="M112 166q38 18 76 0v14q-38 16-76 0z" fill="#d8333b"/><path d="M168 176l10 34h-16l-4-30z" fill="#d8333b"/>
      <circle cx="150" cy="200" r="6" fill="#2b2b3a"/><circle cx="150" cy="226" r="6" fill="#2b2b3a"/>` },
    cadou: { name: 'cadoul', svg: `${bgCard('#ffe0e6', '#fff4f6')}${dots}<rect x="50" y="120" width="200" height="150" rx="14" fill="#3d7be0"/><rect x="40" y="96" width="220" height="46" rx="12" fill="#2d5fb3"/>
      <rect x="135" y="96" width="30" height="174" fill="#ffd25a"/><path d="M150 96c-40-60-100-30-50 0zM150 96c40-60 100-30 50 0z" fill="#ffd25a" stroke="#d4951c" stroke-width="4"/>
      ${[[80, 180], [210, 200], [90, 240], [200, 150]].map(([x, y]) => `<path d="M${x} ${y - 10}l3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="#fff"/>`).join('')}` }
  };

  // ───────── fundaluri pentru sarcinile de construcție (400 × 300) ─────────
  const bases = {
    brad: `<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid meet"><rect width="400" height="300" rx="20" fill="#1f355f"/><rect y="250" width="400" height="50" fill="#eef4ff"/>
      <path d="M200 30l-70 80h140zM200 80l-100 110h200zM200 140l-130 110h260z" fill="#2f9a5c"/><rect x="184" y="248" width="32" height="30" fill="#6b4226"/></svg>`,
    om: `<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid meet"><rect width="400" height="300" rx="20" fill="#9fd0ff"/><rect y="240" width="400" height="60" fill="#fff"/>
      <circle cx="200" cy="214" r="64" fill="#fff" stroke="#cfe2f5" stroke-width="4"/><circle cx="200" cy="112" r="48" fill="#fff" stroke="#cfe2f5" stroke-width="4"/></svg>`,
    cadou: `<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid meet"><rect width="400" height="300" rx="20" fill="#fff4f6"/><rect x="80" y="100" width="240" height="170" rx="14" fill="#d8333b"/><rect x="70" y="76" width="260" height="44" rx="12" fill="#b42730"/></svg>`,
    robot: `<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid meet"><rect width="400" height="300" rx="20" fill="#e8eef6"/><rect x="150" y="60" width="100" height="80" rx="16" fill="#9aa6b2"/><rect x="130" y="146" width="140" height="110" rx="18" fill="#7d8a96"/><rect x="60" y="262" width="280" height="14" rx="7" fill="#c9d3dc"/></svg>`
  };

  window.ART = { scene, elf, santa, pictures, bases };
})();
