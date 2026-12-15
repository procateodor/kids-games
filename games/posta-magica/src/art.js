/* =========================================================
   POȘTA MAGICĂ V2.0 – ilustrații (SVG desenat în cod, fără fișiere și fără emoji)
   ART.scene()          oficiul poștal (fundalul ecranului principal)
   ART.elf()            spiridușul poștaș; expresii prin clase: m-idle, m-happy,
                        m-think, m-cheer, m-wow, m-kind
   ART.envelope(i, o)   plicul tridimensional de pe raft
   ART.stamp(n, level)  timbrul colecționabil
   ART.motif(name)      motivele timbrelor
   ART.picto(word)      imagini pentru cuvintele din sarcinile celor mici
   ART.badge(id)        insignele
   ART.postmark()       ștampila „LIVRAT CU BUCURIE!”
   ART.icon(name)       pictogramele interfeței
   ========================================================= */
(() => {
  'use strict';
  let uid = 0;
  const id = p => `${p}${++uid}`;
  const f = n => Math.round(n * 10) / 10;

  /* ───────── paleta CRED ÎN EDUCAȚIE ───────── */
  const C = { navy: '#10264c', navy2: '#1b3d70', gold: '#e8ad35', gold2: '#f6d27a', red: '#bd2530', red2: '#8f1a23', cream: '#fff8e9', ink: '#24324a' };

  /* ───────── pictogramele interfeței (24 × 24) ───────── */
  const ICONS = {
    sound: '<path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    mute: '<path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 9l6 6M22 9l-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    full: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
    unfull: '<path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
    report: '<path d="M6 3h9l4 4v14H6z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9 11h7M9 15h7M9 7h3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    album: '<rect x="3" y="4" width="18" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><rect x="6" y="7" width="5" height="5" rx="1" fill="currentColor"/><rect x="13" y="7" width="5" height="5" rx="1" fill="currentColor" opacity=".55"/><path d="M6 15.5h12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    help: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.8.4-1.1.9-1.1 1.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="17" r="1.3" fill="currentColor"/>',
    reset: '<path d="M4 12a8 8 0 1 0 2.4-5.7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M4 4v5h5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
    shuffle: '<path d="M3 7h4c4 0 6 10 10 10h4M3 17h4c1.6 0 2.8-1.6 3.9-3.5M14 8.5C15 7.6 16 7 17 7h4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M18 4l3 3-3 3M18 14l3 3-3 3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    hint: '<path d="M9 18h6M10 21h4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z" fill="none" stroke="currentColor" stroke-width="2"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>',
    cross: '<path d="M7 7l10 10M17 7L7 17" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
    back: '<path d="M14 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
    close: '<path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
    send: '<path d="M3 11l18-7-7 18-2.5-7.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M11.5 14.5L21 4" stroke="currentColor" stroke-width="2"/>',
    print: '<path d="M7 9V3h10v6M7 17H4v-7h16v7h-3" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><rect x="7" y="14" width="10" height="7" fill="none" stroke="currentColor" stroke-width="2"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5M4 20h16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
    speak: '<path d="M4 9h3l5-4v14l-5-4H4z" fill="currentColor"/><path d="M15 9.5c1.2 1.4 1.2 3.6 0 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="19.5" cy="7" r="1.4" fill="currentColor"/><circle cx="19.5" cy="12" r="1.4" fill="currentColor"/><circle cx="19.5" cy="17" r="1.4" fill="currentColor"/>',
    undo: '<path d="M9 14L4 9l5-5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 9h10a6 6 0 0 1 0 12h-3" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
    star: '<path d="M12 2.8l2.8 5.7 6.3.9-4.6 4.4 1.1 6.2L12 17l-5.6 3 1.1-6.2L2.9 9.4l6.3-.9z" fill="currentColor"/>',
    motion: '<circle cx="12" cy="12" r="3" fill="currentColor"/><path d="M3 12h3M18 12h3M12 3v3M12 18v3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    pencil: '<path d="M4 20l1-5L16 4l4 4L9 19z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M13.5 6.5l4 4" stroke="currentColor" stroke-width="2"/>',
    hand: '<path d="M8 13V6.5a1.5 1.5 0 0 1 3 0V12M11 11V4.5a1.5 1.5 0 0 1 3 0V12M14 11.5V6a1.5 1.5 0 0 1 3 0v8c0 4-2.5 7-6 7-2.6 0-4-1.4-5.4-3.6L3.8 14a1.5 1.5 0 0 1 2.4-1.8L8 14.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>',
    mail: '<rect x="3" y="5.5" width="18" height="13" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3.5 7l8.5 6.5L20.5 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>'
  };
  const icon = (name, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[name] || ''}</svg>`;

  /* ───────── fereastră cu orășelul de poveste ───────── */
  function townWindow(x, y, w, h) {
    const k = id('win');
    const arch = `M0 ${h}V${f(w / 2)}A${f(w / 2)} ${f(w / 2)} 0 0 1 ${w} ${f(w / 2)}V${h}Z`;
    const houses = [[10, 70, 50, C.red2], [58, 92, 44, '#5b3a6b'], [100, 60, 56, '#1f5a4f'], [150, 84, 46, '#7a3b2a'], [192, 66, 52, '#2c4a7a'], [238, 96, 48, '#6b2f3a']]
      .filter(([hx]) => hx < w).map(([hx, hh, hw, c], i) => {
        const by = h - 26, top = by - hh;
        const win = Array.from({ length: 2 }, (_, r) => Array.from({ length: 2 }, (_, c2) => `<rect class="lit" style="--d:${(i * 3 + r * 2 + c2) % 7}" x="${hx + 8 + c2 * (hw - 26) / 1}" y="${top + 14 + r * 22}" width="10" height="12" rx="2"/>`).join('')).join('');
        return `<path d="M${hx} ${by}V${top}l${f(hw / 2)}-${f(hw * 0.45)} ${f(hw / 2)} ${f(hw * 0.45)}V${by}z" fill="${c}"/>
          <path d="M${hx - 4} ${top + 2}l${f(hw / 2 + 4)}-${f(hw * 0.45 + 4)} ${f(hw / 2 + 4)} ${f(hw * 0.45 + 4)}" fill="none" stroke="#f4f7ff" stroke-width="6" stroke-linejoin="round"/>${win}`;
      }).join('');
    const flakes = Array.from({ length: 16 }, (_, i) => `<circle class="flake" style="--d:-${(i * 0.73) % 6}s;--t:${5 + (i % 4)}s" cx="${(i * 41) % w}" cy="${(i * 67) % h}" r="${1.4 + (i % 3) * 0.8}"/>`).join('');
    return `<g transform="translate(${x},${y})">
      <clipPath id="${k}"><path d="${arch}"/></clipPath>
      <g clip-path="url(#${k})">
        <rect width="${w}" height="${h}" fill="url(#nightSky)"/>
        <circle cx="${w - 60}" cy="64" r="24" fill="#fff4cf"/><circle cx="${w - 60}" cy="64" r="46" fill="#fff4cf" opacity=".12"/>
        ${Array.from({ length: 9 }, (_, i) => `<circle cx="${(i * 53 + 20) % w}" cy="${30 + (i * 37) % 110}" r="1.6" fill="#fff" opacity=".8"/>`).join('')}
        <path d="M0 ${h - 70}Q${w * 0.3} ${h - 110} ${w * 0.6} ${h - 80}T${w} ${h - 90}V${h}H0z" fill="#2c4778"/>
        ${houses}
        <rect y="${h - 30}" width="${w}" height="30" fill="#eef3ff"/>
        <g class="snowfall">${flakes}</g>
      </g>
      <path d="${arch}" fill="none" stroke="#5b3720" stroke-width="18"/>
      <path d="${arch}" fill="none" stroke="#c99a5b" stroke-width="5"/>
      <path d="M${w / 2} 4V${h}M0 ${f(h * 0.55)}H${w}" stroke="#5b3720" stroke-width="10"/>
      <rect x="-22" y="${h - 6}" width="${w + 44}" height="20" rx="6" fill="url(#woodLight)"/>
      <path d="M-18 ${h - 4}q22-16 46-4q30-14 60 0q30-14 60 0q30-14 60 0q30-14 60 0q22-12 46 4z" fill="#fff"/>
    </g>`;
  }
  /* ───────── lampion ───────── */
  const lantern = (x, len) => `<g transform="translate(${x},0)">
      <path d="M0 0V${len}" stroke="#3a2614" stroke-width="3"/>
      <circle class="glow" cx="0" cy="${len + 46}" r="90" fill="url(#lampGlow)"/>
      <path d="M-20 ${len}h40l-6 14h-28z" fill="#3a2a1a"/>
      <rect x="-24" y="${len + 14}" width="48" height="62" rx="8" fill="#ffe3a0" stroke="#3a2a1a" stroke-width="5"/>
      <path d="M-24 ${len + 45}h48M0 ${len + 14}v62" stroke="#3a2a1a" stroke-width="3"/>
      <path d="M-26 ${len + 76}h52l-8 12h-36z" fill="#3a2a1a"/>
      <circle cx="0" cy="${len + 45}" r="9" fill="#fff8d8"/>
    </g>`;
  /* ───────── raftul cu porumbare (căsuțele pentru scrisori) ───────── */
  function pigeonholes(x, y) {
    const cols = 7, rows = 4, cw = 66, ch = 56, k = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const cx = c * cw, cy = r * ch, n = (r * 7 + c * 3) % 5;
      k.push(`<rect x="${cx + 6}" y="${cy + 6}" width="${cw - 12}" height="${ch - 12}" rx="3" fill="#3b2414"/>`);
      if (n < 3) k.push(`<g transform="translate(${cx + 12},${cy + 18 - n * 3}) rotate(${n * 3 - 3})"><rect width="${cw - 24}" height="28" rx="2" fill="${['#fff4dc', '#f6e1e1', '#e5eefc'][n]}"/><path d="M0 0l${(cw - 24) / 2} 14 ${(cw - 24) / 2}-14" fill="none" stroke="#c9b28a" stroke-width="2"/></g>`);
      if (n === 3) k.push(`<rect x="${cx + 14}" y="${cy + 20}" width="${cw - 28}" height="26" rx="3" fill="#b8333b"/><rect x="${cx + 30}" y="${cy + 20}" width="6" height="26" fill="${C.gold}"/>`);
    }
    return `<g transform="translate(${x},${y})">
      <rect x="-14" y="-14" width="${cols * cw + 28}" height="${rows * ch + 28}" rx="10" fill="url(#woodDark)"/>
      <rect x="-6" y="-6" width="${cols * cw + 12}" height="${rows * ch + 12}" rx="6" fill="#6b4024"/>
      ${k.join('')}
    </g>`;
  }
  /* ───────── bradul ───────── */
  function tree(x, y, s = 1) {
    const orn = [[0, 70, C.red], [-34, 120, C.gold], [30, 128, '#3d6fd6'], [-52, 186, '#3d6fd6'], [8, 176, C.red], [56, 196, C.gold], [-24, 236, C.gold], [40, 250, C.red], [-76, 262, C.red], [80, 270, '#3d6fd6']];
    return `<g transform="translate(${x},${y}) scale(${s})">
      <path d="M0 10L-70 120H70ZM0 70L-96 190H96ZM0 140L-122 290H122Z" fill="url(#treeG)"/>
      <path d="M-70 120q18 9 35 0q17 9 35 0q17 9 35 0q17 9 35 0M-96 190q24 11 48 0q24 11 48 0q24 11 48 0q24 11 48 0M-122 290q30 11 61 0q30 11 61 0q30 11 61 0q30 11 61 0" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".9"/>
      <rect x="-16" y="288" width="32" height="34" fill="#5b3720"/>
      ${orn.map(([ox, oy, c], i) => `<circle cx="${ox}" cy="${oy}" r="11" fill="${c}"/><circle cx="${ox - 3.5}" cy="${oy - 3.5}" r="3.5" fill="#fff" opacity=".65"/><circle class="tw" style="--d:${i % 5}" cx="${ox + 14}" cy="${oy + 8}" r="3.4" fill="#fff6c4"/>`).join('')}
      <path d="M0 -14l7 15 16 2-12 11 3 16-14-8-14 8 3-16-12-11 16-2z" fill="url(#goldG)" stroke="#a86d0c" stroke-width="1.5"/>
    </g>`;
  }
  const giftBox = (x, y, w, h, c1, rib) => `<g transform="translate(${x},${y})"><rect width="${w}" height="${h}" rx="4" fill="${c1}"/><rect width="${w}" height="${h}" rx="4" fill="url(#boxShade)"/><rect x="${f(w / 2 - 5)}" width="10" height="${h}" fill="${rib}"/><path d="M${f(w / 2)} 0c-14-16-28-4-14 4zM${f(w / 2)} 0c14-16 28-4 14 4z" fill="${rib}"/></g>`;

  /* ───────── scena principală (1600 × 720) ───────── */
  function scene() {
    return `<svg class="scene-svg" viewBox="0 0 1600 720" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="wallG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9cf9f"/><stop offset=".55" stop-color="#d8b07a"/><stop offset="1" stop-color="#a87648"/></linearGradient>
      <radialGradient id="ambient" cx=".5" cy=".35" r=".7"><stop offset="0" stop-color="#fff2c8" stop-opacity=".75"/><stop offset=".6" stop-color="#ffd98a" stop-opacity=".15"/><stop offset="1" stop-color="#3a1f10" stop-opacity=".45"/></radialGradient>
      <linearGradient id="nightSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c1d3d"/><stop offset="1" stop-color="#2d4f8f"/></linearGradient>
      <linearGradient id="woodDark" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a5530"/><stop offset="1" stop-color="#4e2c16"/></linearGradient>
      <linearGradient id="woodLight" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c58b52"/><stop offset="1" stop-color="#8a5530"/></linearGradient>
      <linearGradient id="counterTop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9a46a"/><stop offset=".4" stop-color="#b9824c"/><stop offset="1" stop-color="#7d4c27"/></linearGradient>
      <linearGradient id="counterFront" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a4622"/><stop offset="1" stop-color="#3f2210"/></linearGradient>
      <linearGradient id="goldG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe7a1"/><stop offset=".5" stop-color="#e8ad35"/><stop offset="1" stop-color="#a86d0c"/></linearGradient>
      <linearGradient id="navyG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#23497f"/><stop offset="1" stop-color="#0b1c3a"/></linearGradient>
      <linearGradient id="redG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e04a4f"/><stop offset="1" stop-color="#8f1a23"/></linearGradient>
      <linearGradient id="treeG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a9e66"/><stop offset="1" stop-color="#16583a"/></linearGradient>
      <linearGradient id="boxShade" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".25"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></linearGradient>
      <radialGradient id="lampGlow"><stop offset="0" stop-color="#ffe7a0" stop-opacity=".7"/><stop offset="1" stop-color="#ffe7a0" stop-opacity="0"/></radialGradient>
      <linearGradient id="floorG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a3519"/><stop offset="1" stop-color="#2c170a"/></linearGradient>
    </defs>

    <rect width="1600" height="720" fill="url(#wallG)"/>
    ${Array.from({ length: 16 }, (_, i) => `<path d="M${i * 100 + 50} 0V470" stroke="#8a5f38" stroke-opacity=".12" stroke-width="2"/>`).join('')}
    <!-- lambriu -->
    <rect y="430" width="1600" height="290" fill="url(#woodDark)"/>
    ${Array.from({ length: 10 }, (_, i) => `<rect x="${i * 160 + 14}" y="452" width="132" height="90" rx="6" fill="none" stroke="#2f1a0c" stroke-opacity=".45" stroke-width="4"/><rect x="${i * 160 + 18}" y="456" width="124" height="82" rx="4" fill="#fff" fill-opacity=".04"/>`).join('')}
    <rect y="424" width="1600" height="14" fill="url(#woodLight)"/>

    ${townWindow(70, 70, 300, 330)}
    ${townWindow(1230, 70, 300, 330)}

    <!-- firma -->
    <g transform="translate(800,26)">
      <path d="M-260 70Q0 -20 260 70V104Q0 20 -260 104Z" fill="url(#navyG)" stroke="url(#goldG)" stroke-width="6"/>
      <path id="signArc" d="M-224 86Q0 12 224 86" fill="none"/>
      <text class="sign-txt"><textPath href="#signArc" startOffset="50%" text-anchor="middle">POȘTA MAGICĂ</textPath></text>
      <text class="sign-sub" x="0" y="124" text-anchor="middle">Oficiul poștal din Ținutul Iernii</text>
    </g>

    ${pigeonholes(568, 200)}
    <!-- ghirlanda de brad peste raft -->
    <path d="M540 190q65 40 130 0t130 0 130 0 130 0 130 0" fill="none" stroke="#1f6b45" stroke-width="16" stroke-linecap="round"/>
    <path d="M540 190q65 40 130 0t130 0 130 0 130 0 130 0" fill="none" stroke="#2f8f5c" stroke-width="7" stroke-dasharray="3 9" stroke-linecap="round"/>
    ${[670, 800, 930].map(x => `<path d="M${x} 192c-18-16-34-2-16 6zM${x} 192c18-16 34-2 16 6z" fill="${C.red}"/><circle cx="${x}" cy="195" r="6" fill="${C.red2}"/>`).join('')}
    ${[605, 735, 865, 995].map((x, i) => `<circle class="tw" style="--d:${i}" cx="${x}" cy="212" r="5" fill="${i % 2 ? C.gold2 : '#ff8a8a'}"/>`).join('')}

    ${lantern(470, 70)}
    ${lantern(1130, 70)}

    <!-- cutia poștală -->
    <g transform="translate(430,300)">
      <rect x="-6" y="120" width="12" height="70" fill="#3a2a1a"/>
      <path d="M-50 20Q-50 -24 0 -24T50 20V128H-50Z" fill="url(#redG)"/>
      <path d="M-50 20Q-50 -24 0 -24T50 20" fill="none" stroke="#ffd98a" stroke-width="5"/>
      <rect x="-30" y="22" width="60" height="9" rx="4" fill="#3a1010"/>
      <rect x="-34" y="52" width="68" height="40" rx="6" fill="#fff3d6"/>
      <text x="0" y="69" text-anchor="middle" class="box-txt">SCRISORI</text><text x="0" y="85" text-anchor="middle" class="box-txt small">PENTRU MOȘ</text>
      <circle cx="0" cy="110" r="6" fill="url(#goldG)"/>
    </g>

    ${tree(1395, 250, 0.95)}

    <!-- tejgheaua din lemn masiv -->
    <path d="M0 560L40 520H1560L1600 560Z" fill="url(#counterTop)"/>
    <path d="M40 520H1560" stroke="#f3c88f" stroke-width="3" opacity=".7"/>
    <rect y="560" width="1600" height="160" fill="url(#counterFront)"/>
    <rect y="560" width="1600" height="10" fill="#2a1508" opacity=".5"/>
    ${Array.from({ length: 8 }, (_, i) => `<rect x="${i * 200 + 18}" y="586" width="164" height="112" rx="10" fill="none" stroke="url(#goldG)" stroke-width="3" opacity=".55"/>`).join('')}
    <!-- obiecte pe tejghea -->
    <g transform="translate(205,486)">
      ${[0, 1, 2, 3].map(i => `<rect x="${i * 2}" y="${-i * 9}" width="92" height="40" rx="3" fill="${['#fff4dc', '#e5eefc', '#f6e1e1', '#fff4dc'][i]}" stroke="#c9b28a" stroke-width="2" transform="rotate(${i * 2 - 3})"/>`).join('')}
      <path d="M8 -22l42 18 42-18" fill="none" stroke="#c9b28a" stroke-width="2"/>
      <circle cx="76" cy="-10" r="8" fill="${C.red}"/>
    </g>
    ${giftBox(1030, 478, 58, 46, '#c62c34', C.gold)}${giftBox(1086, 494, 40, 30, '#2c5ea8', '#fff')}
    <g transform="translate(1160,500)">
      <path d="M-30 20q0-38 30-38t30 38z" fill="url(#goldG)"/><rect x="-36" y="18" width="72" height="8" rx="4" fill="#a86d0c"/><circle cx="0" cy="-22" r="6" fill="#a86d0c"/>
    </g>
    <g transform="translate(1225,470)">
      <rect x="-50" y="36" width="100" height="14" rx="4" fill="#5b3720"/>
      ${[-30, 0, 30].map((sx, i) => `<rect x="${sx - 7}" y="0" width="14" height="24" rx="5" fill="${[C.red, C.navy2, '#2f8f5c'][i]}"/><rect x="${sx - 11}" y="24" width="22" height="12" rx="2" fill="#3a2a1a"/>`).join('')}
    </g>
    </svg>`;
  }

  /* ───────── spiridușul poștaș ───────── */
  function elf(opts = {}) {
    const k = id('elf');
    return `<svg class="elf ${opts.cls || ''} m-idle" viewBox="0 0 240 320" aria-hidden="true" focusable="false">
    <defs>
      <radialGradient id="${k}sk" cx=".42" cy=".38" r=".7"><stop offset="0" stop-color="#ffe3cf"/><stop offset=".55" stop-color="#f5c3a0"/><stop offset="1" stop-color="#d9946c"/></radialGradient>
      <radialGradient id="${k}ir" cx=".5" cy=".45" r=".55"><stop offset="0" stop-color="#7fd0a8"/><stop offset=".7" stop-color="#2f8f6a"/><stop offset="1" stop-color="#1c5b43"/></radialGradient>
      <linearGradient id="${k}coat" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2b5596"/><stop offset="1" stop-color="#0d2147"/></linearGradient>
      <linearGradient id="${k}hat" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e2474d"/><stop offset="1" stop-color="#8f1a23"/></linearGradient>
      <linearGradient id="${k}bag" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b07a45"/><stop offset="1" stop-color="#6b4223"/></linearGradient>
    </defs>
    <ellipse class="shadow" cx="120" cy="312" rx="62" ry="8" fill="#000" opacity=".22"/>
    <g class="body">
      <!-- picioare și pantofi -->
      <path d="M98 262v34h16v-34zM126 262v34h16v-34z" fill="#1c2b3f"/>
      <path d="M100 292q-30 2-34-14 10 8 20 6h28l2 8zM140 292q30 2 34-14-10 8-20 6h-28l-2 8z" fill="#6b2a1f"/>
      <!-- mâna stângă cu scrisoarea -->
      <g class="arm arm-l">
        <path d="M76 176q-26 22-26 52" stroke="url(#${k}coat)" stroke-width="22" stroke-linecap="round" fill="none"/>
        <circle cx="50" cy="230" r="12" fill="#f5f0e6"/>
        <g class="held-letter" transform="translate(26,206) rotate(-14)"><rect width="46" height="32" rx="3" fill="#fffaf0" stroke="#c9b28a" stroke-width="2"/><path d="M0 0l23 16 23-16" fill="none" stroke="#c9b28a" stroke-width="2"/><circle cx="23" cy="18" r="6" fill="${C.red}"/></g>
      </g>
      <!-- haina de poștaș -->
      <path d="M74 166Q120 146 166 166L178 262Q120 280 62 262Z" fill="url(#${k}coat)"/>
      <path d="M120 156V270" stroke="#0a1730" stroke-width="3" opacity=".6"/>
      ${[184, 210, 236].map(y => `<circle cx="132" cy="${y}" r="5" fill="url(#goldG)"/><circle cx="108" cy="${y}" r="5" fill="url(#goldG)"/>`).join('')}
      <path d="M66 246h108" stroke="${C.gold}" stroke-width="5"/>
      <!-- geanta poștașului -->
      <path d="M86 164L170 236" stroke="#5b3720" stroke-width="7"/>
      <g transform="translate(150,224)"><rect width="50" height="42" rx="8" fill="url(#${k}bag)"/><path d="M0 12h50" stroke="#4e2c16" stroke-width="3"/><rect x="8" y="-10" width="34" height="18" rx="2" fill="#fffaf0" stroke="#c9b28a" stroke-width="2" transform="rotate(-6 25 0)"/><circle cx="25" cy="24" r="5" fill="url(#goldG)"/></g>
      <!-- mâna dreaptă -->
      <g class="arm arm-r"><path d="M164 176q26 22 26 50" stroke="url(#${k}coat)" stroke-width="22" stroke-linecap="round" fill="none"/><circle cx="190" cy="228" r="12" fill="#f5f0e6"/></g>
      <!-- fularul -->
      <path d="M80 156q40 18 80 0l4 16q-44 20-88 0z" fill="${C.red}"/><path d="M84 160q36 14 72 0" stroke="${C.gold}" stroke-width="3" fill="none"/>
      <path class="scarf-end" d="M138 170l14 34-12 4-12-32z" fill="${C.red}"/><path d="M140 196l10-2" stroke="${C.gold}" stroke-width="3"/>
      <!-- capul -->
      <g class="head">
        <path class="ear ear-l" d="M64 104Q30 86 24 64q26 6 50 30z" fill="url(#${k}sk)"/><path d="M60 100Q40 88 34 74q16 6 30 20z" fill="#f29a92" opacity=".6"/>
        <path class="ear ear-r" d="M176 104q34-18 40-40-26 6-50 30z" fill="url(#${k}sk)"/><path d="M180 100q20-12 26-26-16 6-30 20z" fill="#f29a92" opacity=".6"/>
        <ellipse cx="120" cy="108" rx="58" ry="56" fill="url(#${k}sk)"/>
        <path d="M66 84q10-34 54-34t54 34q-20-14-54-14T66 84z" fill="#9a5a2c"/>
        <path d="M70 86q8-12 22-14-6 8-6 18zM170 86q-8-12-22-14 6 8 6 18z" fill="#7a4220"/>
        <!-- căciula -->
        <g class="hat">
          <path class="hat-tip" d="M68 72Q76 14 128 6Q190 0 206 52Q184 34 168 42Q174 60 172 72Z" fill="url(#${k}hat)"/>
          <circle class="bell" cx="206" cy="56" r="11" fill="url(#goldG)"/><path d="M200 60h12" stroke="#a86d0c" stroke-width="2"/>
          <rect x="60" y="64" width="120" height="22" rx="11" fill="#fff8e9"/><path d="M66 70q54 8 108 0" stroke="#e8dcc5" stroke-width="4" fill="none"/>
          <g transform="translate(120,75)"><circle r="9" fill="url(#goldG)"/><path d="M-4 -2h8v5h-8z" fill="${C.navy}"/></g>
        </g>
        <!-- sprâncene -->
        <g class="brows"><path class="br-n" d="M84 94q12-8 24-2M132 92q12-6 24 2" stroke="#6b3a1a" stroke-width="5" fill="none" stroke-linecap="round"/><path class="br-k" d="M84 92q12 2 24-2M132 90q12 4 24 2" stroke="#6b3a1a" stroke-width="5" fill="none" stroke-linecap="round"/><path class="br-w" d="M84 88q12-10 24-6M132 82q12-4 24 6" stroke="#6b3a1a" stroke-width="5" fill="none" stroke-linecap="round"/></g>
        <!-- ochii mari -->
        <g class="eyes">
          <g class="eye-open">
            <ellipse cx="96" cy="114" rx="15" ry="18" fill="#fff"/><ellipse cx="144" cy="114" rx="15" ry="18" fill="#fff"/>
            <g class="pupils"><circle cx="98" cy="116" r="10" fill="url(#${k}ir)"/><circle cx="146" cy="116" r="10" fill="url(#${k}ir)"/><circle cx="98" cy="117" r="5.5" fill="#132018"/><circle cx="146" cy="117" r="5.5" fill="#132018"/><circle cx="101.5" cy="112" r="3.2" fill="#fff"/><circle cx="149.5" cy="112" r="3.2" fill="#fff"/><circle cx="95" cy="121" r="1.5" fill="#fff" opacity=".8"/><circle cx="143" cy="121" r="1.5" fill="#fff" opacity=".8"/></g>
            <path class="lids" d="M80 104q16-14 32 0v-10H80zM128 104q16-14 32 0v-10h-32z" fill="#efb995"/>
          </g>
          <g class="eye-happy"><path d="M82 118q14-16 28 0M130 118q14-16 28 0" stroke="#3a2416" stroke-width="5.5" fill="none" stroke-linecap="round"/></g>
        </g>
        <circle cx="80" cy="136" r="10" fill="#ff8f8f" opacity=".45"/><circle cx="160" cy="136" r="10" fill="#ff8f8f" opacity=".45"/>
        ${[[76, 128], [84, 132], [156, 130], [164, 126]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.6" fill="#b5653b" opacity=".6"/>`).join('')}
        <ellipse cx="120" cy="130" rx="8" ry="6" fill="#e89b7a"/><ellipse cx="118" cy="128" rx="3" ry="2" fill="#fff" opacity=".6"/>
        <!-- gura -->
        <path class="mo mo-smile" d="M104 144q16 14 32 0" stroke="#7a2e2e" stroke-width="4.5" fill="none" stroke-linecap="round"/>
        <g class="mo mo-laugh"><path d="M100 142q20 30 40 0z" fill="#7a2e2e"/><path d="M106 150q14 10 28 0" fill="#ff8f8f"/><path d="M102 142h36" stroke="#fff" stroke-width="4"/></g>
        <ellipse class="mo mo-o" cx="120" cy="148" rx="7" ry="9" fill="#7a2e2e"/>
        <path class="mo mo-kind" d="M108 148q12 6 24 0" stroke="#7a2e2e" stroke-width="4.5" fill="none" stroke-linecap="round"/>
        <path class="mo mo-hmm" d="M110 150q8-4 20 2" stroke="#7a2e2e" stroke-width="4.5" fill="none" stroke-linecap="round"/>
      </g>
    </g>
    </svg>`;
  }

  /* ───────── motivele timbrelor (desen într-un pătrat 100 × 100) ───────── */
  const MOTIFS = {
    brad: '<path d="M50 10L24 48h12L18 76h64L64 48h12z" fill="#2f8f5c"/><rect x="44" y="76" width="12" height="14" fill="#6b4223"/><circle cx="50" cy="12" r="5" fill="#f6d27a"/><circle cx="40" cy="58" r="4" fill="#bd2530"/><circle cx="60" cy="66" r="4" fill="#f6d27a"/>',
    clopotel: '<path d="M50 16c-16 0-22 14-22 30v14l-8 10h60l-8-10V46c0-16-6-30-22-30z" fill="#e8ad35"/><circle cx="50" cy="76" r="7" fill="#a86d0c"/><path d="M38 30q12-8 24 0" stroke="#fff" stroke-width="4" fill="none" opacity=".6"/><path d="M34 14q-10 6-10 16M66 14q10 6 10 16" stroke="#bd2530" stroke-width="5" fill="none" stroke-linecap="round"/>',
    stea: '<path d="M50 10l11 23 25 3-18 17 5 25-23-12-23 12 5-25-18-17 25-3z" fill="#e8ad35"/><path d="M50 22l6 13 14 2" stroke="#fff" stroke-width="3" fill="none" opacity=".6"/>',
    fulg: '<g stroke="#2c5ea8" stroke-width="6" stroke-linecap="round"><path d="M50 12v76M17 31l66 38M17 69l66-38"/><path d="M50 24l-8-8M50 24l8-8M50 76l-8 8M50 76l8 8" stroke-width="4"/></g>',
    cadou: '<rect x="18" y="38" width="64" height="48" rx="4" fill="#bd2530"/><rect x="14" y="28" width="72" height="14" rx="3" fill="#8f1a23"/><rect x="45" y="28" width="10" height="58" fill="#e8ad35"/><path d="M50 28c-14-20-30-8-14 0zM50 28c14-20 30-8 14 0z" fill="#e8ad35"/>',
    glob: '<path d="M44 14h12v10H44z" fill="#e8ad35"/><circle cx="50" cy="56" r="32" fill="#2c5ea8"/><path d="M22 50q28 12 56 0M20 62q30 12 60 0" stroke="#f6d27a" stroke-width="4" fill="none"/><circle cx="38" cy="44" r="7" fill="#fff" opacity=".55"/>',
    sanie: '<path d="M14 72h64q12 0 12-12" stroke="#a86d0c" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M26 72v-8M66 72v-8" stroke="#a86d0c" stroke-width="5"/><path d="M20 40h50q10 0 12 10l2 14H24z" fill="#bd2530"/><path d="M28 34h20v8H28z" fill="#2f8f5c"/><path d="M50 26h18v16H50z" fill="#e8ad35"/>',
    felinar: '<path d="M50 8v8" stroke="#3a2a1a" stroke-width="4"/><path d="M36 18h28l-4 8H40z" fill="#3a2a1a"/><rect x="32" y="26" width="36" height="46" rx="6" fill="#ffe3a0" stroke="#3a2a1a" stroke-width="5"/><circle cx="50" cy="49" r="8" fill="#ff9f1c"/><path d="M30 72h40l-6 10H36z" fill="#3a2a1a"/>',
    scrisoare: '<rect x="12" y="26" width="76" height="50" rx="4" fill="#fff8e9" stroke="#c9b28a" stroke-width="3"/><path d="M14 28l36 28 36-28" fill="none" stroke="#c9b28a" stroke-width="3"/><circle cx="50" cy="58" r="10" fill="#bd2530"/><path d="M45 58h10" stroke="#fff" stroke-width="3"/>',
    om: '<circle cx="50" cy="66" r="22" fill="#fff" stroke="#c9d8ee" stroke-width="3"/><circle cx="50" cy="34" r="16" fill="#fff" stroke="#c9d8ee" stroke-width="3"/><circle cx="44" cy="31" r="2.5" fill="#24324a"/><circle cx="56" cy="31" r="2.5" fill="#24324a"/><path d="M50 36l12 3-12 3z" fill="#ff8a1f"/><path d="M36 46q14 6 28 0v6q-14 6-28 0z" fill="#bd2530"/><rect x="38" y="12" width="24" height="10" rx="2" fill="#24324a"/>',
    inima: '<path d="M50 84L18 50a18 18 0 0 1 32-22 18 18 0 0 1 32 22z" fill="#bd2530"/><path d="M28 40a8 8 0 0 1 10-8" stroke="#fff" stroke-width="4" fill="none" opacity=".6"/>',
    carte: '<path d="M14 26q18-6 36 4v54q-18-10-36-4z" fill="#2c5ea8"/><path d="M86 26q-18-6-36 4v54q18-10 36-4z" fill="#1b3d70"/><path d="M20 34q14-4 26 2M20 44q14-4 26 2M54 36q12-6 26-2M54 46q12-6 26-2" stroke="#f6d27a" stroke-width="3" fill="none"/>'
  };
  const motif = name => `<svg class="motif" viewBox="0 0 100 100" aria-hidden="true" focusable="false">${MOTIFS[name] || MOTIFS.scrisoare}</svg>`;

  /* ───────── timbrul colecționabil ───────── */
  const STAMP_BG = ['#fff3d6', '#e6f0ff', '#fde6e6', '#e7f5ea', '#f1e8ff'];
  const STAMP_FRAME = [C.gold, '#2c5ea8', C.red, '#2f8f5c', '#6b4aa0'];
  function stamp(motifName, level, label) {
    const k = id('st');
    // marginea perforată: cerculețe tăiate dintr-un dreptunghi
    const holes = [];
    for (let i = 0; i <= 10; i++) { holes.push(`<circle cx="${i * 12}" cy="0" r="4"/>`, `<circle cx="${i * 12}" cy="140" r="4"/>`); }
    for (let i = 0; i <= 11; i++) { holes.push(`<circle cx="0" cy="${i * 12.7}" r="4"/>`, `<circle cx="120" cy="${i * 12.7}" r="4"/>`); }
    return `<svg class="stamp-svg" viewBox="0 0 120 140" aria-hidden="true" focusable="false">
      <defs><mask id="${k}"><rect width="120" height="140" fill="#fff"/><g fill="#000">${holes.join('')}</g></mask></defs>
      <g mask="url(#${k})"><rect width="120" height="140" fill="#fffdf6"/>
        <rect x="10" y="10" width="100" height="120" rx="3" fill="${STAMP_BG[level % 5]}" stroke="${STAMP_FRAME[level % 5]}" stroke-width="3"/>
        <g transform="translate(18,20) scale(.84)">${MOTIFS[motifName] || MOTIFS.scrisoare}</g>
        <text x="60" y="112" text-anchor="middle" class="stamp-lbl">${label || 'POȘTA MAGICĂ'}</text>
        <text x="100" y="26" text-anchor="end" class="stamp-val">${level + 1}</text>
      </g></svg>`;
  }

  /* ───────── plicul tridimensional ───────── */
  const ENV = [
    { body: '#fbeed2', flap: '#f0d9a8', edge: '#c9a46a' },
    { body: '#fbe3df', flap: '#f2c3bd', edge: '#c98a83' },
    { body: '#e6eefc', flap: '#c9d8f2', edge: '#8aa3cf' },
    { body: '#efe7fb', flap: '#d9c9f1', edge: '#a28ac9' },
    { body: '#e6f3e6', flap: '#c8e3c8', edge: '#86b486' }
  ];
  function envelope(i, opts = {}) {
    const p = ENV[i % 5], k = id('env');
    return `<svg class="env-svg" viewBox="0 0 220 150" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="${k}b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".5" stop-color="${p.body}"/><stop offset="1" stop-color="${p.flap}"/></linearGradient>
        <linearGradient id="${k}f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.flap}"/><stop offset="1" stop-color="${p.body}"/></linearGradient>
        <radialGradient id="${k}s" cx=".4" cy=".35" r=".65"><stop offset="0" stop-color="#e2565c"/><stop offset=".6" stop-color="#b3202a"/><stop offset="1" stop-color="#7a1018"/></radialGradient>
        <pattern id="${k}p" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 6L6 0" stroke="#000" stroke-opacity=".025" stroke-width="2"/></pattern>
      </defs>
      <rect x="4" y="8" width="212" height="136" rx="10" fill="url(#${k}b)" stroke="${p.edge}" stroke-width="2"/>
      <rect x="4" y="8" width="212" height="136" rx="10" fill="url(#${k}p)"/>
      <path d="M8 140L96 82M212 140L124 82" stroke="${p.edge}" stroke-width="2" opacity=".55"/>
      <path d="M6 12Q110 98 214 12Z" fill="url(#${k}f)" stroke="${p.edge}" stroke-width="2"/>
      <path d="M20 16Q110 84 200 16" stroke="#fff" stroke-width="2" fill="none" opacity=".5"/>
      <!-- timbrul din colț -->
      <g transform="translate(160,92) rotate(4)"><rect x="-2" y="-2" width="44" height="46" rx="2" fill="#fff" stroke="${p.edge}" stroke-dasharray="3 2"/><g transform="translate(2,3) scale(.38)">${MOTIFS[opts.motif] || MOTIFS.scrisoare}</g></g>
      <!-- adresa -->
      <path d="M28 104h86M28 116h70M28 128h54" stroke="${p.edge}" stroke-width="3" stroke-linecap="round" opacity=".55"/>
      <!-- sigiliul de ceară (rupt, după livrare) -->
      ${opts.opened ? '<g transform="translate(110,74)" opacity=".55"><path d="M-14 -10l8 4-4 8 6 10-12-2zM14 -12l-6 8 6 6-4 12 10-8z" fill="#8f1a23"/></g>' : ''}
      <g transform="translate(110,74)" ${opts.opened ? 'style="display:none"' : ''}>
        <path d="M0 -24c8 0 10 6 16 8s8 8 6 16 2 12-4 18-10 2-18 6-12-2-18-6-8-10-6-18 0-14 6-16 10-8 18-8z" fill="url(#${k}s)"/>
        <circle r="13" fill="none" stroke="#7a1018" stroke-width="2.5" opacity=".7"/>
        <path d="M-6 -6l6 3 6-3v10l-6 3-6-3z" fill="#ffd2c8" opacity=".75"/>
      </g>
    </svg>`;
  }

  /* ───────── ștampila „LIVRAT CU BUCURIE!” ───────── */
  function postmark() {
    return `<svg class="postmark-svg" viewBox="0 0 320 150" aria-hidden="true" focusable="false">
      <g fill="none" stroke="#b3202a" stroke-width="6"><rect x="8" y="8" width="304" height="134" rx="18"/><rect x="20" y="20" width="280" height="110" rx="12" stroke-width="3"/></g>
      <text x="160" y="70" text-anchor="middle" class="pm-1">LIVRAT</text>
      <text x="160" y="112" text-anchor="middle" class="pm-2">CU BUCURIE!</text>
      <g fill="#b3202a">${[34, 286].map(x => `<circle cx="${x}" cy="75" r="6"/>`).join('')}</g>
    </svg>`;
  }

  /* ───────── imagini pentru cuvinte (sarcinile celor mici) ───────── */
  const P = {
    'sanie': MOTIFS.sanie,
    'brad': MOTIFS.brad,
    'sac': '<path d="M30 30q20-12 40 0l10 50q-30 12-60 0z" fill="#b07a45"/><path d="M34 30q16 8 32 0" stroke="#6b4223" stroke-width="5" fill="none"/><path d="M40 22l10 10 10-10" stroke="#bd2530" stroke-width="5" fill="none" stroke-linecap="round"/><rect x="40" y="50" width="20" height="16" rx="2" fill="#e8ad35" opacity=".8"/>',
    'băț': '<path d="M24 82L76 18" stroke="#8a5530" stroke-width="10" stroke-linecap="round"/><path d="M52 48l14 4" stroke="#8a5530" stroke-width="6" stroke-linecap="round"/><path d="M60 26q8-4 12 4" stroke="#2f8f5c" stroke-width="5" fill="none"/>',
    'soare': '<circle cx="50" cy="50" r="20" fill="#f7b32b"/>' + Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4; return `<path d="M${f(50 + Math.cos(a) * 28)} ${f(50 + Math.sin(a) * 28)}L${f(50 + Math.cos(a) * 40)} ${f(50 + Math.sin(a) * 40)}" stroke="#f7b32b" stroke-width="6" stroke-linecap="round"/>`; }).join('') + '<circle cx="43" cy="46" r="2.5" fill="#7a4a1a"/><circle cx="57" cy="46" r="2.5" fill="#7a4a1a"/><path d="M43 56q7 6 14 0" stroke="#7a4a1a" stroke-width="3" fill="none"/>',
    'bec': '<path d="M50 14a24 24 0 0 0-14 43c3 3 4 7 4 11h20c0-4 1-8 4-11a24 24 0 0 0-14-43z" fill="#ffe27a" stroke="#d9a21b" stroke-width="3"/><rect x="40" y="70" width="20" height="14" rx="3" fill="#9aa6b2"/><path d="M42 76h16M42 81h16" stroke="#6b7785" stroke-width="2"/><path d="M44 44l6 10 6-10" stroke="#d9a21b" stroke-width="3" fill="none"/>',
    'ren': '<path d="M36 26q-10-14-4-22M36 18l-8-4M64 26q10-14 4-22M64 18l8-4" stroke="#8a5530" stroke-width="5" fill="none" stroke-linecap="round"/><ellipse cx="50" cy="52" rx="22" ry="26" fill="#a0683a"/><ellipse cx="50" cy="66" rx="13" ry="11" fill="#d9a77a"/><circle cx="50" cy="62" r="7" fill="#bd2530"/><circle cx="42" cy="46" r="3.5" fill="#24324a"/><circle cx="58" cy="46" r="3.5" fill="#24324a"/><path d="M28 40l-10-6M72 40l10-6" stroke="#a0683a" stroke-width="8" stroke-linecap="round"/>',
    'masă': '<rect x="14" y="36" width="72" height="12" rx="3" fill="#a0683a"/><path d="M22 48v34M78 48v34" stroke="#7a4a24" stroke-width="7" stroke-linecap="round"/><path d="M38 28h24l-2 8H40z" fill="#fff" stroke="#c9b28a" stroke-width="2"/><circle cx="50" cy="24" r="4" fill="#bd2530"/>',
    'ramură': '<path d="M14 80Q50 50 86 22" stroke="#7a4a24" stroke-width="6" fill="none" stroke-linecap="round"/>' + [[30, 66], [44, 56], [58, 44], [72, 33]].map(([x, y]) => `<path d="M${x} ${y}l-8-12M${x} ${y}l12-6M${x} ${y}l-14 2" stroke="#2f8f5c" stroke-width="4" stroke-linecap="round"/>`).join('') + '<circle cx="62" cy="52" r="6" fill="#bd2530"/>',
    'mănușă': '<path d="M34 86V48q0-24 18-24 16 0 16 20v4l8-8q8-6 12 2l-12 18v26z" fill="#bd2530"/><rect x="32" y="74" width="46" height="14" rx="4" fill="#fff8e9"/><path d="M40 50h20M40 60h20" stroke="#f6d27a" stroke-width="4"/>',
    'rachetă': '<path d="M50 10q20 18 18 52H32q-2-34 18-52z" fill="#e8eef6" stroke="#9aa6b2" stroke-width="2"/><path d="M50 10q10 9 15 22H35q5-13 15-22z" fill="#bd2530"/><circle cx="50" cy="44" r="8" fill="#2c5ea8" stroke="#9aa6b2" stroke-width="3"/><path d="M32 52l-12 18h14zM68 52l12 18H66z" fill="#bd2530"/><path d="M42 64q8 26 16 0z" fill="#ff9f1c"/>',
    'măr': '<path d="M50 30q-26-12-30 18 2 34 30 36 28-2 30-36-4-30-30-18z" fill="#d7323a"/><path d="M50 30q0-14 6-18" stroke="#6b4223" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M54 18q14-8 20 4-12 4-20-4z" fill="#2f8f5c"/><ellipse cx="36" cy="46" rx="5" ry="9" fill="#fff" opacity=".45"/>',
    'Bunicii': '<circle cx="50" cy="40" r="20" fill="#f5c3a0"/><path d="M30 36q2-24 20-24t20 24q-6-12-20-12T30 36z" fill="#e6e6ec"/><circle cx="50" cy="16" r="8" fill="#e6e6ec"/><circle cx="43" cy="40" r="5" fill="none" stroke="#24324a" stroke-width="2"/><circle cx="57" cy="40" r="5" fill="none" stroke="#24324a" stroke-width="2"/><path d="M44 50q6 5 12 0" stroke="#7a2e2e" stroke-width="2.5" fill="none"/><path d="M22 92q0-30 28-30t28 30z" fill="#6b4aa0"/><path d="M38 64l12 10 12-10" fill="#fff8e9"/>',
    'Brăduțului': MOTIFS.brad,
    'Omului de zăpadă': MOTIFS.om,
    'Moșul pune darurile în sac.': '<path d="M24 50q16-10 32 0l8 38q-24 10-48 0z" fill="#b07a45"/>' + MOTIFS.cadou.replace(/<rect x="18" y="38" width="64" height="48"/, '<rect x="56" y="54" width="36" height="30"').replace(/<rect x="14" y="28" width="72" height="14"/, '<rect x="54" y="48" width="40" height="8"').replace(/<rect x="45" y="28" width="10" height="58"/, '<rect x="71" y="48" width="6" height="36"').replace(/<path d="M50 28c-14-20-30-8-14 0zM50 28c14-20 30-8 14 0z"/, '<path d="M74 48c-8-12-18-4-8 0zM74 48c8-12 18-4 8 0z"') + '<path d="M28 22q12-14 24 0v10H28z" fill="#bd2530"/><circle cx="40" cy="30" r="9" fill="#f5c3a0"/><path d="M30 34q10 18 20 0" fill="#fff"/>',
    'Moșul pornește cu sania.': MOTIFS.sanie + '<path d="M6 60h8M2 50h10M8 40h6" stroke="#9fc3ef" stroke-width="3" stroke-linecap="round"/><circle cx="38" cy="22" r="8" fill="#f5c3a0"/><path d="M30 20q8-14 16 0z" fill="#bd2530"/><path d="M30 26q8 12 16 0" fill="#fff"/>',
    'Copiii primesc darurile.': '<circle cx="32" cy="30" r="11" fill="#f5c3a0"/><path d="M22 26q10-14 20 0" fill="#6b3a1a"/><path d="M18 84q0-38 14-38t14 38z" fill="#2c5ea8"/><circle cx="68" cy="32" r="11" fill="#e9b48f"/><path d="M58 28q10-16 20 0v6q-10-6-20 0z" fill="#d1a053"/><path d="M54 84q0-36 14-36t14 36z" fill="#bd2530"/><rect x="38" y="56" width="24" height="20" rx="2" fill="#e8ad35"/><rect x="48" y="56" width="4" height="20" fill="#bd2530"/><path d="M50 56c-6-8-12-2-6 0zM50 56c6-8 12-2 6 0z" fill="#bd2530"/>',
    'Mulțumesc pentru ajutor!': '<circle cx="50" cy="50" r="34" fill="#ffd75a"/><path d="M34 46q6-8 12 0M54 46q6-8 12 0" stroke="#5a3b16" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M34 58q16 18 32 0" stroke="#5a3b16" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M74 26c4-6 12-2 8 4l-8 8-8-8c-4-6 4-10 8-4z" fill="#bd2530"/>',
    'Nu mă interesează.': '<circle cx="50" cy="50" r="34" fill="#cfd6e0"/><circle cx="38" cy="46" r="4" fill="#24324a"/><circle cx="62" cy="46" r="4" fill="#24324a"/><path d="M36 64h28" stroke="#24324a" stroke-width="4" stroke-linecap="round"/><path d="M30 34l14 4M70 34l-14 4" stroke="#24324a" stroke-width="3" stroke-linecap="round"/>',
    'Pleacă de aici!': '<circle cx="50" cy="50" r="34" fill="#f29a92"/><path d="M30 36l16 8M70 36l-16 8" stroke="#24324a" stroke-width="4" stroke-linecap="round"/><circle cx="38" cy="50" r="4" fill="#24324a"/><circle cx="62" cy="50" r="4" fill="#24324a"/><path d="M36 70q14-12 28 0" stroke="#24324a" stroke-width="4" fill="none" stroke-linecap="round"/>'
  };
  const picto = word => (P[word] ? `<svg class="picto" viewBox="0 0 100 100" aria-hidden="true" focusable="false">${P[word]}</svg>` : '');

  /* ───────── insignele (medalioane) ───────── */
  const BADGE_SYM = {
    first: MOTIFS.scrisoare, level: '<path d="M22 34h56l-6 50H28z" fill="#8a5530"/><path d="M22 34q28-22 56 0" fill="none" stroke="#5b3720" stroke-width="6"/><rect x="34" y="22" width="32" height="20" rx="2" fill="#fff8e9" stroke="#c9b28a" stroke-width="2"/><circle cx="50" cy="60" r="8" fill="#e8ad35"/>',
    persevere: '<path d="M10 84L40 34l14 20 12-14 24 44z" fill="#2c5ea8"/><path d="M40 34l7 10-7 6-7-6z" fill="#fff"/><path d="M66 40v-26l16 6-16 6" fill="#bd2530" stroke="#5b3720" stroke-width="3"/>',
    selfcheck: '<rect x="20" y="14" width="60" height="74" rx="6" fill="#fff8e9" stroke="#c9b28a" stroke-width="3"/>' + [30, 50, 70].map(y => `<path d="M28 ${y}l5 5 9-10" stroke="#2f8f5c" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M48 ${y + 1}h24" stroke="#c9b28a" stroke-width="4" stroke-linecap="round"/>`).join(''),
    writer: '<path d="M24 80l6-20 40-40 14 14-40 40z" fill="#2c5ea8"/><path d="M24 80l6-20 14 14z" fill="#f6d27a"/><path d="M66 24l14 14" stroke="#fff" stroke-width="3"/><path d="M14 88h40" stroke="#24324a" stroke-width="4" stroke-linecap="round"/>',
    thinker: P.bec,
    together: '<circle cx="34" cy="34" r="12" fill="#f5c3a0"/><circle cx="66" cy="34" r="12" fill="#e9b48f"/><path d="M14 86q0-34 20-34t20 34z" fill="#2c5ea8"/><path d="M46 86q0-34 20-34t20 34z" fill="#bd2530"/><path d="M40 66q10 8 20 0" stroke="#f6d27a" stroke-width="6" stroke-linecap="round" fill="none"/>',
    reflect: '<path d="M18 30q0-14 32-14t32 14v20q0 14-32 14l-14 14v-14q-18-2-18-14z" fill="#fff8e9" stroke="#c9b28a" stroke-width="3"/><circle cx="36" cy="40" r="4" fill="#24324a"/><circle cx="50" cy="40" r="4" fill="#24324a"/><circle cx="64" cy="40" r="4" fill="#24324a"/>',
    collector: '<rect x="18" y="22" width="40" height="48" rx="2" fill="#fff" stroke="#bd2530" stroke-width="3" stroke-dasharray="4 2"/><rect x="42" y="34" width="40" height="48" rx="2" fill="#fff3d6" stroke="#e8ad35" stroke-width="3" stroke-dasharray="4 2"/><path d="M62 48l4 8 9 1-7 6 2 9-8-4-8 4 2-9-7-6 9-1z" fill="#e8ad35"/>',
    master: '<path d="M18 70l-4-42 20 18 16-26 16 26 20-18-4 42z" fill="#e8ad35" stroke="#a86d0c" stroke-width="3"/><circle cx="50" cy="20" r="5" fill="#bd2530"/><rect x="18" y="70" width="64" height="12" rx="3" fill="#a86d0c"/>'
  };
  function badge(sym) {
    const k = id('bd');
    return `<svg class="badge-svg" viewBox="0 0 120 120" aria-hidden="true" focusable="false">
      <defs><radialGradient id="${k}" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#fffbe9"/><stop offset="1" stop-color="#f3dfaa"/></radialGradient></defs>
      ${Array.from({ length: 16 }, (_, i) => `<path d="M60 4l7 14-7 4-7-4z" fill="#e8ad35" transform="rotate(${i * 22.5} 60 60)"/>`).join('')}
      <circle cx="60" cy="60" r="46" fill="#10264c"/><circle cx="60" cy="60" r="40" fill="url(#${k})" stroke="#e8ad35" stroke-width="3"/>
      <g transform="translate(26,26) scale(.68)">${BADGE_SYM[sym] || ''}</g>
    </svg>`;
  }

  window.ART = { scene, elf, envelope, stamp, motif, MOTIFS, picto, hasPicto: w => !!P[w], badge, postmark, icon, C };
})();
