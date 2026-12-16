/* =========================================================
   SALVĂM CRĂCIUNUL – ilustrații desenate în cod (SVG)
   ART.villageMap()   harta satului (5 × 4 pătrățele, nordul sus)
   ART.character(k)   'elf' = Spiridușul Păstrător, 'morozel' = Morozel; expresii prin
                      clasele m-idle, m-happy, m-sad, m-think, m-wow, m-cheer
   ART.balloon(it,c)  baloanele probei 4
   ART.star(parts)    Steaua de Aur, refăcută din 5 bucăți
   ART.tree(opts)     Bradul Fermecat pentru scena finală
   ART.sleigh()       sania cu reni (silueta)
   ART.icon(name)     pictogramele interfeței
   ART.counters(...)  obiecte de numărat (proba 2, pregătitoare)
   ========================================================= */
(() => {
  'use strict';
  const C = window.CONTENT;
  let uid = 0;
  const id = p => `${p}${++uid}`;
  const f = n => Math.round(n * 10) / 10;

  /* ───────── pictograme (24 × 24) ───────── */
  const ICONS = {
    puzzle: '<path d="M4 9V5a1 1 0 0 1 1-1h4a2 2 0 1 1 4 0h4a1 1 0 0 1 1 1v4a2 2 0 1 1 0 4v4a1 1 0 0 1-1 1h-4a2 2 0 1 0-4 0H5a1 1 0 0 1-1-1v-4a2 2 0 1 0 0-4z" fill="currentColor"/>',
    numbers: '<path d="M5 8l3-2v12M12 9a2.5 2.5 0 1 1 4 2l-4 5h5M19 6h3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
    map: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9 4v14M15 6v14" stroke="currentColor" stroke-width="2"/><circle cx="17.5" cy="10" r="1.6" fill="currentColor"/>',
    balloon: '<ellipse cx="12" cy="9" rx="6" ry="7" fill="currentColor"/><path d="M12 16l-1.5 2h3zM12 18c0 2-2 2-2 4" fill="none" stroke="currentColor" stroke-width="1.6"/>',
    letter: '<rect x="3" y="6" width="18" height="13" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3.5 7.5l8.5 6 8.5-6" fill="none" stroke="currentColor" stroke-width="2"/>',
    star: '<path d="M12 2.8l2.8 5.7 6.3.9-4.6 4.4 1.1 6.2L12 17l-5.6 3 1.1-6.2L2.9 9.4l6.3-.9z" fill="currentColor"/>',
    sound: '<path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    mute: '<path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 9l6 6M22 9l-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    full: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
    unfull: '<path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
    offline: '<path d="M12 3v11M7 9l5 5 5-5M4 20h16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
    back: '<path d="M14 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
    hint: '<path d="M9 18h6M10 21h4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z" fill="none" stroke="currentColor" stroke-width="2"/>',
    retry: '<path d="M4 12a8 8 0 1 0 2.4-5.7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M4 4v5h5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3.2" fill="currentColor"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>',
    cross: '<path d="M7 7l10 10M17 7L7 17" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
    timer: '<circle cx="12" cy="13" r="8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 9v4l3 2M9 3h6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    trophy: '<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 14v4M8 21h8M9 18h6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    print: '<path d="M7 9V3h10v6M7 17H4v-7h16v7h-3" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><rect x="7" y="14" width="10" height="7" fill="none" stroke="currentColor" stroke-width="2"/>',
    people: '<circle cx="8" cy="8" r="3" fill="currentColor"/><circle cx="16.5" cy="8" r="3" fill="currentColor"/><path d="M2.5 20c0-4 2.5-6 5.5-6s5.5 2 5.5 6zM11 20c.3-3.6 2.6-6 5.5-6 3 0 5.5 2 5.5 6z" fill="currentColor"/>',
    play: '<path d="M7 4l13 8-13 8z" fill="currentColor"/>',
    home: '<path d="M3 11l9-7 9 7M6 9v11h12V9" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>',
    hand: '<path d="M8 13V6.5a1.5 1.5 0 0 1 3 0V12M11 11V4.5a1.5 1.5 0 0 1 3 0V12M14 11.5V6a1.5 1.5 0 0 1 3 0v8c0 4-2.5 7-6 7-2.6 0-4-1.4-5.4-3.6L3.8 14a1.5 1.5 0 0 1 2.4-1.8L8 14.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>',
    speak: '<path d="M4 9h3l5-4v14l-5-4H4z" fill="currentColor"/><path d="M15 9.5c1.2 1.4 1.2 3.6 0 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="19.5" cy="7" r="1.4" fill="currentColor"/><circle cx="19.5" cy="12" r="1.4" fill="currentColor"/><circle cx="19.5" cy="17" r="1.4" fill="currentColor"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2" fill="currentColor"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2.2"/>'
  };
  const icon = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[n] || ''}</svg>`;

  /* ───────── Steaua de Aur, din cinci bucăți ───────── */
  function star(parts = 5, opts = {}) {
    const k = id('st'), pts = [];
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 19 : 48; pts.push([50 + Math.cos(a) * r, 52 + Math.sin(a) * r]); }
    const tri = i => `M50 52L${f(pts[(i * 2 + 9) % 10][0])} ${f(pts[(i * 2 + 9) % 10][1])}L${f(pts[i * 2][0])} ${f(pts[i * 2][1])}L${f(pts[i * 2 + 1][0])} ${f(pts[i * 2 + 1][1])}Z`;
    return `<svg class="star-svg ${opts.cls || ''}" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <defs><radialGradient id="${k}" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#fff7c9"/><stop offset=".5" stop-color="#ffd34d"/><stop offset="1" stop-color="#d48a0c"/></radialGradient></defs>
      ${Array.from({ length: 5 }, (_, i) => `<path class="sp ${i < parts ? 'on' : 'off'}" d="${tri(i)}" fill="${i < parts ? `url(#${k})` : '#ffffff14'}" stroke="${i < parts ? '#a86d0c' : '#ffffff66'}" stroke-width="1.6" stroke-dasharray="${i < parts ? '' : '4 3'}" stroke-linejoin="round"/>`).join('')}
      ${parts >= 5 ? '<circle cx="42" cy="40" r="5" fill="#fff" opacity=".7"/>' : ''}
    </svg>`;
  }

  /* ───────── personajele ───────── */
  const LOOKS = {
    elf: { skin: ['#ffe3cf', '#f5c3a0', '#d9946c'], coat: ['#3aa36b', '#1d6b44'], hat: ['#e2474d', '#8f1a23'], hair: '#9a5a2c', scarf: '#f1c247', iris: ['#7fd0a8', '#2f8f6a'] },
    morozel: { skin: ['#f4fbff', '#d5ecfb', '#9fc8e8'], coat: ['#5aa9e6', '#215c94'], hat: ['#2f6fb5', '#173f72'], hair: '#ffffff', scarf: '#bfe6ff', iris: ['#c9f0ff', '#3a8fd1'] }
  };
  function character(kind = 'elf', opts = {}) {
    const L = LOOKS[kind], k = id('ch');
    const extra = kind === 'elf'
      ? `<g class="prop" transform="translate(176,206)"><circle cx="10" cy="10" r="13" fill="#d8f3ff99" stroke="#6b4226" stroke-width="5"/><path d="M20 20l14 14" stroke="#6b4226" stroke-width="7" stroke-linecap="round"/></g>`
      : `<g class="prop" transform="translate(170,196)"><path d="M14 0l4 10 11 1-8 7 3 11-10-6-10 6 3-11-8-7 11-1z" fill="#ffe27a" stroke="#c98a0c" stroke-width="2" class="held-star"/></g>`;
    const hatDeco = kind === 'elf' ? '<circle class="bell" cx="206" cy="56" r="11" fill="#ffd34d"/>' : '<g transform="translate(206,56)"><path d="M0-12V12M-10-6L10 6M-10 6L10-6" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/></g>';
    const hairPath = kind === 'elf' ? `<path d="M66 84q10-34 54-34t54 34q-20-14-54-14T66 84z" fill="${L.hair}"/>` : `<path d="M62 92q-6-46 58-46t58 46q-8-16-20-18 4 12-6 16-6-14-20-14 2 12-8 14-6-14-16-14 0 12-12 12-8-10-14-10z" fill="${L.hair}" stroke="#d6eaf7" stroke-width="2"/>`;
    return `<svg class="char char-${kind} ${opts.cls || 'm-idle'}" viewBox="0 0 240 320" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="${k}s" cx=".42" cy=".38" r=".7"><stop offset="0" stop-color="${L.skin[0]}"/><stop offset=".55" stop-color="${L.skin[1]}"/><stop offset="1" stop-color="${L.skin[2]}"/></radialGradient>
        <radialGradient id="${k}i" cx=".5" cy=".45" r=".55"><stop offset="0" stop-color="${L.iris[0]}"/><stop offset="1" stop-color="${L.iris[1]}"/></radialGradient>
        <linearGradient id="${k}c" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${L.coat[0]}"/><stop offset="1" stop-color="${L.coat[1]}"/></linearGradient>
        <linearGradient id="${k}h" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${L.hat[0]}"/><stop offset="1" stop-color="${L.hat[1]}"/></linearGradient>
      </defs>
      <ellipse cx="120" cy="312" rx="62" ry="8" fill="#000" opacity=".22"/>
      <g class="body">
        <path d="M98 262v34h16v-34zM126 262v34h16v-34z" fill="#1c2b3f"/>
        <path d="M100 292q-30 2-34-14 10 8 20 6h28l2 8zM140 292q30 2 34-14-10 8-20 6h-28l-2 8z" fill="${L.coat[1]}"/>
        <g class="arm arm-l"><path d="M76 176q-26 22-26 52" stroke="url(#${k}c)" stroke-width="22" stroke-linecap="round" fill="none"/><circle cx="50" cy="230" r="12" fill="${L.skin[1]}"/></g>
        <path d="M74 166Q120 146 166 166L178 262Q120 280 62 262Z" fill="url(#${k}c)"/>
        <path d="M66 262l10 8 10-8 10 8 10-8 10 8 10-8 10 8 10-8 10 8 10-8 10 8" fill="none" stroke="#ffffff88" stroke-width="3"/>
        <rect x="70" y="226" width="100" height="12" rx="4" fill="#3a2a1a"/><rect x="110" y="223" width="20" height="18" rx="3" fill="none" stroke="#ffd34d" stroke-width="3"/>
        <g class="arm arm-r"><path d="M164 176q26 22 26 50" stroke="url(#${k}c)" stroke-width="22" stroke-linecap="round" fill="none"/><circle cx="190" cy="228" r="12" fill="${L.skin[1]}"/>${extra}</g>
        <path d="M80 156q40 18 80 0l4 16q-44 20-88 0z" fill="${L.scarf}"/><path class="scarf-end" d="M138 170l14 34-12 4-12-32z" fill="${L.scarf}"/>
        <g class="head">
          <path d="M64 104Q30 86 24 64q26 6 50 30z" fill="url(#${k}s)"/><path d="M176 104q34-18 40-40-26 6-50 30z" fill="url(#${k}s)"/>
          <ellipse cx="120" cy="108" rx="58" ry="56" fill="url(#${k}s)"/>
          ${hairPath}
          <g class="hat">
            <path class="hat-tip" d="M68 72Q76 14 128 6Q190 0 206 52Q184 34 168 42Q174 60 172 72Z" fill="url(#${k}h)"/>
            ${hatDeco}
            <rect x="60" y="64" width="120" height="22" rx="11" fill="#fff8e9"/>
          </g>
          <g class="brows"><path class="br-n" d="M84 94q12-8 24-2M132 92q12-6 24 2" stroke="${kind === 'elf' ? '#6b3a1a' : '#8bb6d8'}" stroke-width="5" fill="none" stroke-linecap="round"/><path class="br-s" d="M84 88q12 2 24 6M132 94q12-4 24-6" stroke="${kind === 'elf' ? '#6b3a1a' : '#8bb6d8'}" stroke-width="5" fill="none" stroke-linecap="round"/></g>
          <g class="eye-open">
            <ellipse cx="96" cy="114" rx="15" ry="18" fill="#fff"/><ellipse cx="144" cy="114" rx="15" ry="18" fill="#fff"/>
            <g class="pupils"><circle cx="98" cy="116" r="10" fill="url(#${k}i)"/><circle cx="146" cy="116" r="10" fill="url(#${k}i)"/><circle cx="98" cy="117" r="5.5" fill="#132018"/><circle cx="146" cy="117" r="5.5" fill="#132018"/><circle cx="101.5" cy="112" r="3.2" fill="#fff"/><circle cx="149.5" cy="112" r="3.2" fill="#fff"/></g>
          </g>
          <g class="eye-happy"><path d="M82 118q14-16 28 0M130 118q14-16 28 0" stroke="#3a2416" stroke-width="5.5" fill="none" stroke-linecap="round"/></g>
          <circle cx="80" cy="136" r="10" fill="${kind === 'elf' ? '#ff8f8f' : '#9fd3ff'}" opacity=".45"/><circle cx="160" cy="136" r="10" fill="${kind === 'elf' ? '#ff8f8f' : '#9fd3ff'}" opacity=".45"/>
          <ellipse cx="120" cy="130" rx="8" ry="6" fill="${kind === 'elf' ? '#e89b7a' : '#a9cde9'}"/>
          <path class="mo mo-smile" d="M104 144q16 14 32 0" stroke="#7a2e2e" stroke-width="4.5" fill="none" stroke-linecap="round"/>
          <g class="mo mo-laugh"><path d="M100 142q20 30 40 0z" fill="#7a2e2e"/><path d="M102 142h36" stroke="#fff" stroke-width="4"/></g>
          <ellipse class="mo mo-o" cx="120" cy="148" rx="7" ry="9" fill="#7a2e2e"/>
          <path class="mo mo-sad" d="M106 152q14-10 28 0" stroke="#7a2e2e" stroke-width="4.5" fill="none" stroke-linecap="round"/>
          <path class="mo mo-hmm" d="M110 150q8-4 20 2" stroke="#7a2e2e" stroke-width="4.5" fill="none" stroke-linecap="round"/>
          ${kind === 'morozel' ? '<path class="tear" d="M146 136q4 8 0 12-4-4 0-12z" fill="#bfe6ff"/>' : ''}
        </g>
      </g>
    </svg>`;
  }

  /* ───────── harta satului (1000 × 800; pătrățel = 200 × 200) ───────── */
  const CX = c => 100 + c * 200, CY = r => 100 + r * 200;
  const ROOF = { roșu: '#d33b3f', albastru: '#2f6fd0', verde: '#2f9a5c', galben: '#f0b62c', mov: '#8a55c7' };
  function house(p, color) {
    const x = CX(p.c), y = CY(p.r);
    return `<g class="pl">
      <rect x="${x - 50}" y="${y - 22}" width="100" height="72" rx="6" fill="#f4e3c6" stroke="#8a6a44" stroke-width="3"/>
      <path d="M${x - 62} ${y - 18}L${x} ${y - 72}L${x + 62} ${y - 18}Z" fill="${ROOF[color]}" stroke="#00000033" stroke-width="3" stroke-linejoin="round"/>
      <path d="M${x - 60} ${y - 22}L${x} ${y - 74}L${x + 60} ${y - 22}" fill="none" stroke="#fff" stroke-width="9" stroke-linejoin="round" opacity=".9"/>
      <rect x="${x - 38}" y="${y - 6}" width="22" height="20" rx="3" fill="#ffd86b" stroke="#8a6a44" stroke-width="2"/><rect x="${x + 16}" y="${y - 6}" width="22" height="20" rx="3" fill="#ffd86b" stroke="#8a6a44" stroke-width="2"/>
      <rect x="${x - 11}" y="${y + 18}" width="22" height="32" rx="3" fill="#8a5530"/>
      <g class="plate"><rect x="${x - 17}" y="${y - 44}" width="34" height="20" rx="4" fill="#fffdf6" stroke="#8a6a44" stroke-width="2"/><text class="hnum" id="num-${p.id}" x="${x}" y="${y - 29}" text-anchor="middle"></text></g>
      ${p.smoke ? `<rect x="${x + 22}" y="${y - 66}" width="12" height="22" fill="#7a5a3a"/>` : ''}
    </g>`;
  }
  const smoke = p => (p.smoke ? `<g class="smoke" transform="translate(${CX(p.c) + 28},${CY(p.r) - (p.kind === 'casa' ? 70 : 92)})"><circle r="8" fill="#fff" opacity=".8"/><circle cx="8" cy="-14" r="10" fill="#fff" opacity=".65"/><circle cx="2" cy="-32" r="12" fill="#fff" opacity=".45"/></g>` : '');
  function fir(x, y, s = 1) { return `<g transform="translate(${x},${y}) scale(${s})"><path d="M0 -46L-24 -4H24ZM0 -24L-30 18H30Z" fill="#2f8f5c"/><path d="M-24 -4q8 4 16 0q8 4 16 0q8 4 16 0M-30 18q10 5 20 0q10 5 20 0q10 5 20 0" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/><rect x="-5" y="18" width="10" height="10" fill="#6b4226"/></g>`; }
  const PLACE_ART = {
    padure: p => [fir(CX(p.c) - 45, CY(p.r) + 10, 1), fir(CX(p.c) + 10, CY(p.r) - 10, 1.2), fir(CX(p.c) + 55, CY(p.r) + 22, 0.9), fir(CX(p.c) - 10, CY(p.r) + 45, 0.8)].join(''),
    moara: p => { const x = CX(p.c) - 20, y = CY(p.r); return `<rect x="${x - 40}" y="${y - 30}" width="80" height="80" rx="5" fill="#e8d2ac" stroke="#8a6a44" stroke-width="3"/><path d="M${x - 50} ${y - 26}L${x} ${y - 76}L${x + 50} ${y - 26}Z" fill="#8a5530"/><path d="M${x - 48} ${y - 28}L${x} ${y - 76}L${x + 48} ${y - 28}" stroke="#fff" stroke-width="8" fill="none"/><g class="wheel" transform="translate(${x + 52},${y + 22})"><circle r="30" fill="none" stroke="#6b4226" stroke-width="6"/>${Array.from({ length: 8 }, (_, i) => `<path d="M0 0L${f(Math.cos(i * 0.785) * 30)} ${f(Math.sin(i * 0.785) * 30)}" stroke="#6b4226" stroke-width="4"/>`).join('')}</g><rect x="${x - 12}" y="${y + 12}" width="24" height="38" fill="#6b4226"/>`; },
    turn: p => { const x = CX(p.c), y = CY(p.r); return `<rect x="${x - 30}" y="${y - 60}" width="60" height="120" rx="4" fill="#dcc7a0" stroke="#8a6a44" stroke-width="3"/><path d="M${x - 38} ${y - 56}L${x} ${y - 100}L${x + 38} ${y - 56}Z" fill="#2c4a7a"/><circle cx="${x}" cy="${y - 28}" r="20" fill="#fffdf6" stroke="#8a6a44" stroke-width="3"/><path d="M${x} ${y - 28}V${y - 42}M${x} ${y - 28}H${x + 11}" stroke="#24324a" stroke-width="3" stroke-linecap="round"/><rect x="${x - 12}" y="${y + 24}" width="24" height="36" rx="10" fill="#6b4226"/><path d="M${x} ${y - 100}v-14" stroke="#c98a0c" stroke-width="4"/>`; },
    pestera: p => { const x = CX(p.c), y = CY(p.r); return `<path d="M${x - 86} ${y + 52}Q${x - 70} ${y - 70} ${x} ${y - 74}Q${x + 72} ${y - 70} ${x + 86} ${y + 52}Z" fill="#b9dcf3" stroke="#6aa5d1" stroke-width="3"/><path d="M${x - 40} ${y + 52}Q${x - 36} ${y - 10} ${x} ${y - 14}Q${x + 36} ${y - 10} ${x + 40} ${y + 52}Z" fill="#1d3f66"/>${[[-62, -14], [-30, -48], [8, -60], [44, -40], [66, -4]].map(([dx, dy]) => `<path d="M${x + dx} ${y + dy}l8 -22 8 22z" fill="#e8f6ff" stroke="#9cc9ea" stroke-width="2"/>`).join('')}<path d="M${x - 30} ${y + 52}l6-12 6 12M${x + 18} ${y + 52}l5-10 5 10" stroke="#9cc9ea" stroke-width="2" fill="none"/>`; },
    atelier: p => { const x = CX(p.c), y = CY(p.r); return `<rect x="${x - 70}" y="${y - 30}" width="140" height="84" rx="6" fill="#c8434a" stroke="#7a1f25" stroke-width="3"/><path d="M${x - 82} ${y - 26}L${x} ${y - 84}L${x + 82} ${y - 26}Z" fill="#7a3b2a"/><path d="M${x - 80} ${y - 28}L${x} ${y - 86}L${x + 80} ${y - 28}" stroke="#fff" stroke-width="10" fill="none"/><rect x="${x + 24}" y="${y - 80}" width="14" height="28" fill="#6b4226"/><rect x="${x - 22}" y="${y + 8}" width="44" height="46" rx="4" fill="#6b3a1a"/><rect x="${x - 58}" y="${y - 12}" width="26" height="22" rx="3" fill="#ffd86b"/><rect x="${x + 32}" y="${y - 12}" width="26" height="22" rx="3" fill="#ffd86b"/><g transform="translate(${x - 12},${y - 56})"><rect width="24" height="20" rx="2" fill="#2f9a5c"/><rect x="10" width="4" height="20" fill="#ffd34d"/></g>`; },
    scoala: p => { const x = CX(p.c) - 18, y = CY(p.r); return `<rect x="${x - 58}" y="${y - 26}" width="116" height="78" rx="5" fill="#f1e2c4" stroke="#8a6a44" stroke-width="3"/><path d="M${x - 68} ${y - 22}L${x} ${y - 66}L${x + 68} ${y - 22}Z" fill="#a0522d"/><path d="M${x - 66} ${y - 24}L${x} ${y - 68}L${x + 66} ${y - 24}" stroke="#fff" stroke-width="8" fill="none"/>${[-40, -14, 14, 40].map(dx => `<rect x="${x + dx - 9}" y="${y - 8}" width="18" height="18" rx="2" fill="#bfe0ff" stroke="#8a6a44" stroke-width="2"/>`).join('')}<rect x="${x - 10}" y="${y + 20}" width="20" height="32" fill="#6b4226"/><path d="M${x} ${y - 68}v-28" stroke="#6b4226" stroke-width="3"/><path d="M${x} ${y - 96}h22l-6 6 6 6h-22" fill="#d33b3f"/>`; },
    fantana: p => { const x = CX(p.c), y = CY(p.r) + 10; return `<ellipse cx="${x}" cy="${y + 22}" rx="44" ry="16" fill="#9aa6b2"/><rect x="${x - 44}" y="${y - 10}" width="88" height="32" fill="#b9c2cc" stroke="#6b7785" stroke-width="3"/><ellipse cx="${x}" cy="${y - 10}" rx="44" ry="14" fill="#3d6fa8" stroke="#6b7785" stroke-width="3"/><path d="M${x - 40} ${y - 10}V${y - 66}M${x + 40} ${y - 10}V${y - 66}" stroke="#6b4226" stroke-width="6"/><path d="M${x - 52} ${y - 62}L${x} ${y - 88}L${x + 52} ${y - 62}Z" fill="#8a5530"/><path d="M${x - 50} ${y - 64}L${x} ${y - 90}L${x + 50} ${y - 64}" stroke="#fff" stroke-width="7" fill="none"/><path d="M${x} ${y - 62}v22" stroke="#6b4226" stroke-width="2"/><rect x="${x - 8}" y="${y - 42}" width="16" height="14" fill="#8a5530"/>`; },
    brutarie: p => { const x = CX(p.c), y = CY(p.r); return `<rect x="${x - 56}" y="${y - 26}" width="112" height="78" rx="6" fill="#f6dcb4" stroke="#8a6a44" stroke-width="3"/><path d="M${x - 66} ${y - 22}L${x} ${y - 70}L${x + 66} ${y - 22}Z" fill="#c9773a"/><path d="M${x - 64} ${y - 24}L${x} ${y - 72}L${x + 64} ${y - 24}" stroke="#fff" stroke-width="8" fill="none"/><rect x="${x + 24}" y="${y - 70}" width="12" height="24" fill="#7a5a3a"/><rect x="${x - 44}" y="${y - 8}" width="40" height="30" rx="3" fill="#ffd86b" stroke="#8a6a44" stroke-width="2"/><rect x="${x + 10}" y="${y + 6}" width="22" height="46" rx="3" fill="#6b4226"/><g transform="translate(${x - 24},${y - 50})"><circle r="11" fill="#b86b2a"/><circle cx="-4" cy="-3" r="2" fill="#fff"/><circle cx="4" cy="-3" r="2" fill="#fff"/><path d="M-4 4q4 3 8 0" stroke="#fff" stroke-width="1.5" fill="none"/></g>`; },
    lac: p => { const x = CX(p.c), y = CY(p.r) + 6; return `<ellipse cx="${x}" cy="${y}" rx="86" ry="56" fill="#cdeafc" stroke="#9cc9ea" stroke-width="4"/><path d="M${x - 50} ${y - 10}q20 -12 40 0M${x + 4} ${y + 18}q22 -10 42 0M${x - 30} ${y + 28}q12 -6 24 0" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>${[[-30, -4, '#d33b3f'], [34, 4, '#2f6fd0']].map(([dx, dy, c]) => `<g transform="translate(${x + dx},${y + dy})"><circle cy="-22" r="6" fill="#f5c3a0"/><path d="M-6 -16h12l3 16h-18z" fill="${c}"/><path d="M-8 2h8M2 2h8" stroke="#24324a" stroke-width="3"/></g>`).join('')}<path d="M${x + 86} ${y + 8}q20 6 40 10" stroke="#8ac6ef" stroke-width="10" fill="none"/>`; },
    pod: p => { const x = CX(p.c) + 40, y = CY(p.r); return `<path d="M${x - 76} ${y + 6}q76 -44 152 0" fill="none" stroke="#8a5530" stroke-width="22"/><path d="M${x - 76} ${y + 6}q76 -44 152 0" fill="none" stroke="#c58b52" stroke-width="12" stroke-dasharray="8 5"/><path d="M${x - 70} ${y - 6}q70 -44 140 0" fill="none" stroke="#6b4226" stroke-width="4"/>${[-56, -28, 0, 28, 56].map(dx => `<path d="M${x + dx} ${y - 8 - (28 - Math.abs(dx) / 2) * 0.7}v-16" stroke="#6b4226" stroke-width="4"/>`).join('')}`; },
    brad: p => { const x = CX(p.c), y = CY(p.r); return `<g class="magic-tree"><path d="M${x} ${y - 82}L${x - 40} ${y - 30}H${x + 40}ZM${x} ${y - 52}L${x - 56} ${y + 10}H${x + 56}ZM${x} ${y - 16}L${x - 70} ${y + 52}H${x + 70}Z" fill="#2a8a55" stroke="#1d6b44" stroke-width="2"/><path d="M${x - 40} ${y - 30}q10 5 20 0q10 5 20 0q10 5 20 0q10 5 20 0M${x - 70} ${y + 52}q14 6 28 0q14 6 28 0q14 6 28 0q14 6 28 0q14 6 28 0" stroke="#fff" stroke-width="5" fill="none"/>${[[-18, -36, '#d33b3f'], [16, -24, '#ffd34d'], [-30, 6, '#2f6fd0'], [26, 14, '#d33b3f'], [-6, 30, '#ffd34d'], [44, 40, '#2f6fd0'], [-44, 40, '#ffd34d']].map(([dx, dy, c]) => `<circle cx="${x + dx}" cy="${y + dy}" r="7" fill="${c}"/>`).join('')}<rect x="${x - 10}" y="${y + 52}" width="20" height="16" fill="#6b4226"/><path class="missing-star" d="M${x} ${y - 112}l7 15 16 2-12 11 3 16-14-8-14 8 3-16-12-11 16-2z" fill="none" stroke="#ffd34d" stroke-width="3" stroke-dasharray="5 4"/></g>`; },
    jucarii: p => { const x = CX(p.c), y = CY(p.r); return `<rect x="${x - 60}" y="${y - 28}" width="120" height="80" rx="6" fill="#ffe3f0" stroke="#8a6a44" stroke-width="3"/><path d="M${x - 68} ${y - 26}h136l-10 -30h-116z" fill="#d33b3f"/>${[0, 1, 2, 3, 4, 5].map(i => `<path d="M${x - 68 + i * 22.6} ${y - 26}h11.3l-4 -30h-9z" fill="#fff"/>`).join('')}<rect x="${x - 48}" y="${y - 12}" width="54" height="40" rx="4" fill="#bfe0ff" stroke="#8a6a44" stroke-width="2"/><g transform="translate(${x - 21},${y + 12})"><circle cy="-6" r="9" fill="#b07a45"/><circle cx="-7" cy="-13" r="4" fill="#b07a45"/><circle cx="7" cy="-13" r="4" fill="#b07a45"/><ellipse cy="8" rx="10" ry="9" fill="#b07a45"/></g><rect x="${x + 16}" y="${y + 4}" width="24" height="48" rx="3" fill="#6b4226"/>`; },
    grajd: p => { const x = CX(p.c) - 20, y = CY(p.r); return `<rect x="${x - 56}" y="${y - 22}" width="112" height="74" rx="4" fill="#a0683a" stroke="#6b4226" stroke-width="3"/><path d="M${x - 66} ${y - 18}L${x} ${y - 64}L${x + 66} ${y - 18}Z" fill="#7a3b2a"/><path d="M${x - 64} ${y - 20}L${x} ${y - 66}L${x + 64} ${y - 20}" stroke="#fff" stroke-width="8" fill="none"/><path d="M${x - 24} ${y + 52}V${y + 4}h48v48M${x - 24} ${y + 4}l48 48M${x + 24} ${y + 4}l-48 48" stroke="#f4e3c6" stroke-width="4" fill="none"/><g transform="translate(${x},${y - 38})" stroke="#6b4226" stroke-width="4" fill="none" stroke-linecap="round"><path d="M-6 0q-8-10-4-20M-8-10l-8-4M6 0q8-10 4-20M8-10l8-4"/></g>`; },
    posta: p => { const x = CX(p.c), y = CY(p.r); return `<rect x="${x - 60}" y="${y - 28}" width="120" height="80" rx="6" fill="#e6eefc" stroke="#8a6a44" stroke-width="3"/><path d="M${x - 70} ${y - 24}L${x} ${y - 72}L${x + 70} ${y - 24}Z" fill="#1b3d70"/><path d="M${x - 68} ${y - 26}L${x} ${y - 74}L${x + 68} ${y - 26}" stroke="#fff" stroke-width="8" fill="none"/><rect x="${x + 22}" y="${y - 70}" width="12" height="24" fill="#7a5a3a"/><g transform="translate(${x - 18},${y - 50})"><rect width="36" height="24" rx="3" fill="#fff8e9" stroke="#c9b28a" stroke-width="2"/><path d="M0 0l18 13 18-13" fill="none" stroke="#c9b28a" stroke-width="2"/></g><rect x="${x - 10}" y="${y + 18}" width="20" height="34" fill="#6b4226"/><rect x="${x - 50}" y="${y - 8}" width="26" height="20" rx="3" fill="#ffd86b"/><rect x="${x + 24}" y="${y - 8}" width="26" height="20" rx="3" fill="#ffd86b"/><rect x="${x + 64}" y="${y + 8}" width="16" height="30" rx="6" fill="#d33b3f"/>`; },
    sanie: p => { const x = CX(p.c), y = CY(p.r) + 10; return `<path d="M${x - 70} ${y + 30}h120q22 0 22 -22" stroke="#c98a0c" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M${x - 50} ${y + 30}v-12M${x + 30} ${y + 30}v-12" stroke="#c98a0c" stroke-width="6"/><path d="M${x - 62} ${y - 18}h84q22 0 26 20l2 16h-112z" fill="#d33b3f" stroke="#8f1a23" stroke-width="3"/><path d="M${x - 50} ${y - 6}q10-10 20 0" stroke="#ffd34d" stroke-width="3" fill="none"/>${[[-48, -40, '#2f9a5c'], [-20, -46, '#ffd34d'], [8, -38, '#2f6fd0']].map(([dx, dy, c]) => `<rect x="${x + dx}" y="${y + dy}" width="24" height="22" rx="2" fill="${c}"/><rect x="${x + dx + 10}" y="${y + dy}" width="4" height="22" fill="#fff"/>`).join('')}`; }
  };
  function villageMap() {
    const k = id('map');
    const roads = `<path d="M0 360Q250 320 500 360T1000 360M0 560Q250 600 500 560T1000 560M500 0V800M900 0Q880 400 900 800" fill="none" stroke="#e8dcc6" stroke-width="34" stroke-linecap="round"/><path d="M0 360Q250 320 500 360T1000 360M0 560Q250 600 500 560T1000 560M500 0V800M900 0Q880 400 900 800" fill="none" stroke="#d6c4a2" stroke-width="2" stroke-dasharray="10 12"/>`;
    const river = `<path d="M372 -10Q352 120 372 240T360 480T376 810" fill="none" stroke="#8ac6ef" stroke-width="34"/><path d="M372 -10Q352 120 372 240T360 480T376 810" fill="none" stroke="#cdeafc" stroke-width="10" stroke-dasharray="20 26"/>`;
    const decor = [[160, 210], [440, 130], [600, 470], [760, 300], [940, 470], [140, 760], [620, 770], [820, 770], [460, 690], [60, 300]].map(([x, y], i) => (i % 3 === 0 ? `<g transform="translate(${x},${y})"><circle r="16" fill="#fff" stroke="#d6e4f0" stroke-width="2"/><circle cy="-22" r="11" fill="#fff" stroke="#d6e4f0" stroke-width="2"/><path d="M0-22l10 3-10 3z" fill="#ff8a1f"/></g>` : fir(x, y, 0.55))).join('');
    const lamps = [[300, 360], [700, 360], [300, 560], [700, 560]].map(([x, y]) => `<g transform="translate(${x},${y - 10})"><path d="M0 0V-34" stroke="#3a2a1a" stroke-width="3"/><circle cy="-38" r="7" fill="#ffd86b"/><circle cy="-38" r="16" fill="#ffd86b" opacity=".25"/></g>`).join('');
    const places = C.PLACES.map(p => `<g class="place" data-place="${p.id}">${p.kind === 'casa' ? house(p, p.color) : PLACE_ART[p.id](p)}${smoke(p)}<g class="find" id="find-${p.id}" transform="translate(${CX(p.c) + 62},${CY(p.r) + 56})"></g></g>`).join('');
    const grid = `<g class="grid">${[1, 2, 3, 4].map(c => `<path d="M${c * 200} 0V800" />`).join('')}${[1, 2, 3].map(r => `<path d="M0 ${r * 200}H1000" />`).join('')}
      ${C.COLS.map((L, c) => `<g class="glabel"><circle cx="${CX(c)}" cy="-26" r="19"/><text x="${CX(c)}" y="-19">${L}</text></g>`).join('')}
      ${[1, 2, 3, 4].map(r => `<g class="glabel"><circle cx="-26" cy="${CY(r - 1)}" r="19"/><text x="-26" y="${CY(r - 1) + 7}">${r}</text></g>`).join('')}</g>`;
    const north = '<g class="north" transform="translate(-26,-30)"><path d="M0-20L12 8H-12Z" fill="#c8323b"/><text x="0" y="-26" class="ct">N</text></g>';
    return `<svg class="map-svg" viewBox="-54 -66 1108 920" role="img" aria-label="Harta satului de Crăciun" preserveAspectRatio="xMidYMid meet">
      <defs>
        <radialGradient id="${k}g" cx=".5" cy=".45" r=".75"><stop offset="0" stop-color="#ffffff"/><stop offset=".7" stop-color="#eef5fb"/><stop offset="1" stop-color="#d6e6f2"/></radialGradient>
        <pattern id="${k}p" width="40" height="40" patternUnits="userSpaceOnUse"><circle cx="8" cy="10" r="1.4" fill="#cfe0ee"/><circle cx="28" cy="30" r="1.1" fill="#cfe0ee"/></pattern>
      </defs>
      <rect x="-54" y="-66" width="1108" height="920" rx="26" fill="#8a5530"/><rect x="-46" y="-58" width="1092" height="904" rx="20" fill="#f4e3c6"/>
      <svg x="0" y="0" width="1000" height="800" overflow="hidden"><rect width="1000" height="800" fill="url(#${k}g)"/><rect width="1000" height="800" fill="url(#${k}p)"/>
      ${roads}${river}${decor}${lamps}${places}</svg><rect width="1000" height="800" fill="none" stroke="#8a6a44" stroke-width="3"/>${grid}${north}
      <g id="mapSparkles"></g>
    </svg>`;
  }
  const compass = () => `<svg class="compass-svg" viewBox="-60 -60 120 120" role="img" aria-label="Roza vânturilor: N sus, S jos, E dreapta, V stânga"><circle r="56" fill="#fffdf6" stroke="#8a6a44" stroke-width="3"/><circle r="40" fill="none" stroke="#e6d6b4" stroke-width="2"/><path d="M0 -40L9 0H-9ZM0 40L9 0H-9Z" fill="#24324a"/><path d="M0 -40L9 0H-9Z" fill="#c8323b"/><path d="M-40 0L0 8V-8ZM40 0L0 8V-8Z" fill="#8a9aa8"/><circle r="5" fill="#ffd34d"/><g class="ct2"><text y="-44">N</text><text y="56">S</text><text x="50" y="6">E</text><text x="-50" y="6">V</text></g></svg>`;
  /** Desenul obiectului găsit (urma lui Morozel) */
  const FIND_ART = {
    manusa: '<path d="M-10 14V-2q0-14 10-14 9 0 9 11v2l5-5q5-3 7 1l-7 11v10z" fill="#5aa9e6" stroke="#215c94" stroke-width="2"/><rect x="-11" y="8" width="24" height="8" rx="3" fill="#e8f6ff"/>',
    clopotel: '<path d="M0-16c-9 0-12 8-12 17v8l-4 5h32l-4-5V1c0-9-3-17-12-17z" fill="#dfe6ee" stroke="#8a9aa8" stroke-width="2"/><circle cy="16" r="4" fill="#8a9aa8"/>',
    fular: '<path d="M-18-8q18 10 36 0v10q-18 10-36 0z" fill="#bfe6ff" stroke="#3a8fd1" stroke-width="2"/><path d="M8 2l6 16-6 2-4-16z" fill="#bfe6ff" stroke="#3a8fd1" stroke-width="2"/><path d="M-10-2l4 4M0 0l4 4" stroke="#3a8fd1" stroke-width="2"/>',
    cheie: '<circle cx="-9" r="8" fill="none" stroke="#e8ad35" stroke-width="4"/><path d="M-1 0h20M14 0v7M19 0v5" stroke="#e8ad35" stroke-width="4" stroke-linecap="round"/>',
    felinar: '<path d="M-8-18h16l-3 5h-10z" fill="#24324a"/><rect x="-10" y="-13" width="20" height="24" rx="3" fill="#cdeafc" stroke="#24324a" stroke-width="3"/><circle r="5" fill="#9fd3ff"/><path d="M-11 11h22l-3 5h-16z" fill="#24324a"/>',
    urme: '<g fill="#9cc9ea"><ellipse cx="-8" cy="6" rx="5" ry="8"/><ellipse cx="8" cy="-6" rx="5" ry="8"/><circle cx="-11" cy="-4" r="2"/><circle cx="-5" cy="-5" r="2"/><circle cx="5" cy="-16" r="2"/><circle cx="11" cy="-16" r="2"/></g>'
  };
  const findArt = id2 => `<circle r="26" fill="#fff8d6" stroke="#ffd34d" stroke-width="3" class="find-glow"/>${FIND_ART[id2] || ''}`;
  const sparkle = () => '<path d="M0-14l4 10 10 4-10 4-4 10-4-10-10-4 10-4z" fill="#ffe27a" stroke="#c98a0c" stroke-width="1.5"/>';
  /** Miniatura unui loc (pentru indiciile vizuale de la pregătitoare) */
  function placeThumb(pid) {
    const p = C.PLACES.find(x => x.id === pid); if (!p) return '';
    const x = CX(p.c), y = CY(p.r);
    return `<svg class="thumb" viewBox="${x - 100} ${y - 110} 200 200" aria-hidden="true">${p.kind === 'casa' ? house(p, p.color) : PLACE_ART[p.id](p)}</svg>`;
  }

  /* ───────── baloanele probei 4 ───────── */
  const BALLOON_COLORS = ['#f26b7a', '#f5c042', '#5aa9e6', '#6cc58c', '#b48ae8', '#f59a52', '#4fc6b8', '#ee8fc6'];
  function balloon(it, i) {
    const col = BALLOON_COLORS[i % BALLOON_COLORS.length], k = id('bl');
    let inner = '';
    if (it.kind === 'gift') { const s = it.size; inner = `<g transform="translate(60,62) scale(${s})"><rect x="-26" y="-18" width="52" height="40" rx="4" fill="#d33b3f"/><rect x="-30" y="-26" width="60" height="12" rx="3" fill="#a92a30"/><rect x="-4" y="-26" width="8" height="48" fill="#ffd34d"/><path d="M0 -26c-10-14-22-6-10 0zM0 -26c10-14 22-6 10 0z" fill="#ffd34d"/></g>`; }
    else if (it.kind === 'dots') { const pos = [[[60, 62]], [[46, 62], [74, 62]], [[60, 46], [46, 74], [74, 74]], [[46, 48], [74, 48], [46, 76], [74, 76]]][it.value - 1]; inner = pos.map(([x, y]) => `<path transform="translate(${x},${y})" d="M0-12l3.6 7.4 8 1.2-5.8 5.6 1.4 8L0 6.2-7.2 10l1.4-8L-11.6-3.4l8-1.2z" fill="#fff6c4" stroke="#a86d0c" stroke-width="1.5"/>`).join(''); }
    else if (it.kind === 'bells') { inner = Array.from({ length: it.value }, (_, j) => { const cx = 36 + (j % 3) * 24, cy = 36 + Math.floor(j / 3) * 24; return `<path transform="translate(${cx},${cy})" d="M0-9c-5 0-7 4-7 9v4l-2 3h18l-2-3V0c0-5-2-9-7-9z" fill="#ffe27a" stroke="#a86d0c" stroke-width="1.2"/>`; }).join(''); }
    else if (it.kind === 'frac') inner = `<text x="60" y="56" class="bl-frac">${it.num}</text><path d="M44 63h32" stroke="#24324a" stroke-width="4"/><text x="60" y="92" class="bl-frac">${it.den}</text>`;
    else { const t = String(it.label); const size = t.length <= 3 ? 34 : t.length <= 6 ? 24 : t.length <= 9 ? 18 : 14; inner = `<text x="60" y="${62 + size * 0.35}" class="bl-txt" style="font-size:${size}px">${t.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>`; }
    return `<svg class="balloon-svg" viewBox="0 0 120 170" aria-hidden="true">
      <defs><radialGradient id="${k}" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset=".25" stop-color="${col}"/><stop offset="1" stop-color="${col}" stop-opacity=".85"/></radialGradient></defs>
      <path d="M60 128q-6 18 4 40" stroke="#6b7785" stroke-width="2" fill="none"/>
      <ellipse cx="60" cy="62" rx="54" ry="62" fill="url(#${k})"/><path d="M54 122l6 8 6-8z" fill="${col}"/>
      <ellipse cx="60" cy="62" rx="40" ry="40" fill="#fffdf6" opacity=".88"/>
      ${inner}
    </svg>`;
  }

  /* ───────── obiecte de numărat (proba 2, pregătitoare) ───────── */
  function counters(n, kind = 'gift') {
    const g = kind === 'gift' ? '<rect x="-9" y="-6" width="18" height="15" rx="2" fill="#d33b3f"/><rect x="-11" y="-10" width="22" height="5" rx="1" fill="#a92a30"/><rect x="-1.5" y="-10" width="3" height="19" fill="#ffd34d"/>'
      : '<path d="M0-10l3 6.5 7 1-5 4.8 1.2 7L0 5.8-6.2 9.3l1.2-7-5-4.8 7-1z" fill="#ffd34d" stroke="#a86d0c" stroke-width="1"/>';
    return `<span class="counters" aria-hidden="true">${Array.from({ length: n }, () => `<svg viewBox="-12 -12 24 24">${g}</svg>`).join('')}</span>`;
  }

  /* ───────── Bradul Fermecat (finalul) și sania ───────── */
  function tree() {
    const orn = [[0, 120, '#d33b3f'], [-40, 170, '#ffd34d'], [38, 180, '#5aa9e6'], [-64, 250, '#5aa9e6'], [10, 240, '#d33b3f'], [70, 262, '#ffd34d'], [-30, 320, '#ffd34d'], [52, 336, '#d33b3f'], [-96, 360, '#d33b3f'], [100, 370, '#5aa9e6']];
    const lights = Array.from({ length: 26 }, (_, i) => { const y = 90 + i * 12, half = 20 + i * 4.4, x = ((i % 2 ? 1 : -1) * half) * 0.8; return `<circle class="tl" style="--i:${i}" cx="${f(x)}" cy="${y}" r="5"/>`; }).join('');
    return `<svg class="tree-svg" viewBox="-160 -40 320 480" aria-hidden="true">
      <defs><linearGradient id="trg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3ab070"/><stop offset="1" stop-color="#135c37"/></linearGradient><radialGradient id="tglow"><stop offset="0" stop-color="#fff3b0" stop-opacity=".9"/><stop offset="1" stop-color="#fff3b0" stop-opacity="0"/></radialGradient></defs>
      <circle class="tree-glow" cx="0" cy="30" r="120" fill="url(#tglow)"/>
      <path d="M0 40L-80 170H80ZM0 110L-110 260H110ZM0 190L-140 380H140Z" fill="url(#trg)"/>
      <path d="M-80 170q20 9 40 0q20 9 40 0q20 9 40 0q20 9 40 0M-110 260q27 10 55 0q27 10 55 0q27 10 55 0q27 10 55 0M-140 380q35 11 70 0q35 11 70 0q35 11 70 0q35 11 70 0" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/>
      <rect x="-18" y="378" width="36" height="40" fill="#6b4226"/>
      ${orn.map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="12" fill="${c}"/><circle cx="${x - 4}" cy="${y - 4}" r="4" fill="#fff" opacity=".6"/>`).join('')}
      <g class="lights">${lights}</g>
      <g class="tree-top" transform="translate(0,30)"><path d="M0 -40l12 25 27 4-20 19 5 27-24-13-24 13 5-27-20-19 27-4z" fill="none" stroke="#ffd34d" stroke-width="3" stroke-dasharray="6 5" class="empty-star"/></g>
    </svg>`;
  }
  const sleigh = () => {
    const deer = x => `<g transform="translate(${x},44)"><ellipse cx="30" cy="30" rx="25" ry="11"/><path d="M47 25q8-12 13-22l7 4q-5 11-12 22z"/><ellipse cx="68" cy="6" rx="10" ry="6.5"/><circle cx="77" cy="7" r="2.6" class="nose"/><path d="M64 1l-4-12M60-6l-7-3M68 0l3-12M70-6l7-3M12 37l-9 15M19 39l-3 17M41 39l7 14M47 36l11 11M8 26l-8-6" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/></g>`;
    return `<svg class="sleigh-svg" viewBox="0 -10 400 130" aria-hidden="true" fill="currentColor">${deer(0)}${deer(78)}${deer(156)}
      <path d="M232 70q14-4 26-4M100 66q80-10 150 2" stroke="currentColor" stroke-width="1.6" fill="none"/>
      <path d="M262 50h96q14 0 18-18l7 2q-4 26-24 26h-90q-10 0-10-10z"/><path d="M252 92h120q16 0 22-14" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><path d="M276 92v-12M350 92v-12" stroke="currentColor" stroke-width="4"/>
      <circle cx="300" cy="30" r="9"/><path d="M290 50l4-14h14l4 14z"/><path d="M318 50l6-24h26l-4 24z" class="sack"/></svg>`;
  };
  const village = () => `<svg class="village-svg" viewBox="0 0 1000 170" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    ${[[20, 70, 90], [120, 56, 70], [210, 84, 110], [690, 64, 96], [800, 90, 80], [900, 60, 100]].map(([x, h, w]) => `<g fill="#0a1834"><rect x="${x}" y="${150 - h}" width="${w}" height="${h}"/><path d="M${x - 10} ${152 - h}L${x + w / 2} ${112 - h}L${x + w + 10} ${152 - h}Z"/><rect x="${x + w * 0.7}" y="${118 - h}" width="10" height="22"/></g><rect x="${x + w * 0.2}" y="${168 - h}" width="14" height="14" rx="2" fill="#ffd86b"/><rect x="${x + w * 0.6}" y="${168 - h}" width="14" height="14" rx="2" fill="#ffd86b" opacity=".8"/><path d="M${x - 12} ${150 - h}L${x + w / 2} ${110 - h}L${x + w + 12} ${150 - h}" fill="none" stroke="#e8f4ff" stroke-width="6" stroke-linejoin="round"/>`).join('')}
    ${[[330, 1], [380, .8], [620, .9], [660, .7]].map(([x, k]) => `<path transform="translate(${x},150) scale(${k})" d="M0-70L-22-30H22ZM0-48L-28-4H28Z" fill="#0f2a50"/>`).join('')}
    <path d="M0 150Q250 128 500 146T1000 140V170H0Z" fill="#eaf5ff"/></svg>`;
  window.ART = { icon, star, character, villageMap, findArt, sparkle, placeThumb, balloon, counters, tree, sleigh, village, compass, ROOF };
})();
