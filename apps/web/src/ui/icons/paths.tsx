import type { ReactNode } from 'react';

/** One custom set on a 24 × 24 grid, 3 px stroke, round caps and joins (doc 03 §6.3). `fill` marks solid icons. */
export const ICONS = {
  play: <path d="M8 5.5v13l10.5-6.5z" data-fill />,
  pause: <><path d="M8.5 5.5v13" /><path d="M15.5 5.5v13" /></>,
  restart: <><path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5" /><path d="M4.5 4.5v4h4" /></>,
  next: <><path d="M5 12h13" /><path d="M13 6.5 18.5 12 13 17.5" /></>,
  back: <><path d="M19 12H6" /><path d="M11 6.5 5.5 12l5.5 5.5" /></>,
  close: <><path d="M6.5 6.5l11 11" /><path d="M17.5 6.5l-11 11" /></>,
  home: <><path d="M4.5 11 12 4.5l7.5 6.5" /><path d="M6.5 9.5v9.5h11V9.5" /><path d="M10 19v-5h4v5" /></>,
  levels: <><circle cx="6" cy="17" r="2.5" /><circle cx="12" cy="9" r="2.5" /><circle cx="18" cy="15" r="2.5" /><path d="M7.5 15l3-4" /><path d="M13.8 10.8l2.5 2.5" /></>,
  hint: <><path d="M9 18h6" /><path d="M10 21h4" /><path d="M12 3.5a5.5 5.5 0 0 0-3.2 10c.7.5 1.2 1.3 1.2 2.2V16h4v-.3c0-.9.5-1.7 1.2-2.2A5.5 5.5 0 0 0 12 3.5z" /></>,
  'sound-on': <><path d="M4.5 9.5h3l4.5-4v13l-4.5-4h-3z" /><path d="M15.5 9a4 4 0 0 1 0 6" /><path d="M18 6.5a7.5 7.5 0 0 1 0 11" /></>,
  'sound-off': <><path d="M4.5 9.5h3l4.5-4v13l-4.5-4h-3z" /><path d="M16 9.5l5 5" /><path d="M21 9.5l-5 5" /></>,
  voice: <><path d="M5 6.5h14v9H11l-4 3.5v-3.5H5z" /><path d="M9 11h0" /><path d="M12 11h0" /><path d="M15 11h0" /></>,
  fullscreen: <><path d="M4.5 9V4.5H9" /><path d="M15 4.5h4.5V9" /><path d="M19.5 15v4.5H15" /><path d="M9 19.5H4.5V15" /></>,
  'fullscreen-exit': <><path d="M9 4.5V9H4.5" /><path d="M19.5 9H15V4.5" /><path d="M15 19.5V15h4.5" /><path d="M4.5 15H9v4.5" /></>,
  settings: <><circle cx="12" cy="12" r="3" /><path d="M12 3.5v2.5M12 18v2.5M3.5 12H6M18 12h2.5M6 6l1.8 1.8M16.2 16.2 18 18M6 18l1.8-1.8M16.2 7.8 18 6" /></>,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  star: <path d="M12 3.8l2.5 5.2 5.6.7-4.1 3.9 1 5.6L12 16.5l-5 2.7 1-5.6-4.1-3.9 5.6-.7z" />,
  sticker: <><path d="M5 5h14v8.5L13.5 19H5z" /><path d="M13.5 19v-5.5H19" /></>,
  filter: <><path d="M4.5 6.5h15" /><path d="M7.5 12h9" /><path d="M10.5 17.5h3" /></>,
  search: <><circle cx="10.5" cy="10.5" r="6" /><path d="M15 15l4.5 4.5" /></>,
  'offline-ready': <><path d="M7 18.5a4.5 4.5 0 0 1-.6-9 6 6 0 0 1 11.6 1.5 3.8 3.8 0 0 1-.5 7.5z" /><path d="M9.5 13.5l2 2 3.5-3.5" /></>,
  update: <><path d="M19.5 12a7.5 7.5 0 1 1-2.4-5.5" /><path d="M19.5 4.5v4h-4" /><path d="M12 8.5v4l2.5 1.5" /></>,
  teacher: <><circle cx="9" cy="7.5" r="3" /><path d="M3.5 19.5a5.5 5.5 0 0 1 11 0" /><path d="M15 6h5.5v7H15" /><path d="M17 15.5l-3.5-3" /></>,
  trash: <><path d="M4.5 7h15" /><path d="M9.5 7V4.5h5V7" /><path d="M6.5 7l1 12.5h9l1-12.5" /></>,
  scale: <><path d="M12 4.5v15" /><path d="M8 19.5h8" /><path d="M4.5 8h15" /><path d="M4.5 8 2.5 13h4z" /><path d="M19.5 8l-2 5h4z" /></>,
  lock: <><rect x="5.5" y="10.5" width="13" height="9" rx="2" /><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" /></>,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2" /><path d="M12 19.5v2" /><path d="M2.5 12h2" /><path d="M19.5 12h2" /><path d="M5.3 5.3l1.4 1.4" /><path d="M17.3 17.3l1.4 1.4" /><path d="M5.3 18.7l1.4-1.4" /><path d="M17.3 6.7l1.4-1.4" /></>,
  moon: <path d="M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10z" />,
  auto: <><circle cx="12" cy="12" r="8" /><path d="M12 4a8 8 0 0 1 0 16z" data-fill /></>,
  // D-102: the high-contrast look (an eye), a folded map (the lost page) and a closed garden gate (a locked level)
  contrast: <><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" /><circle cx="12" cy="12" r="3" data-fill /></>,
  map: <><path d="M3.5 6.5 9 4.5l6 2 5.5-2v13l-5.5 2-6-2-5.5 2z" /><path d="M9 4.5v13" /><path d="M15 6.5v13" /></>,
  gate: <><path d="M4.5 20V6" /><path d="M19.5 20V6" /><path d="M4.5 9h15" /><path d="M4.5 16h15" /><path d="M9.5 9v7" /><path d="M14.5 9v7" /></>,
  mail: <><rect x="3.5" y="6" width="17" height="12" rx="2.5" /><path d="m4.5 7.5 7.5 5.5 7.5-5.5" /></>,
  globe: <><circle cx="12" cy="12" r="8" /><path d="M4 12h16" /><path d="M12 4c2.4 2.3 3.5 5 3.5 8s-1.1 5.7-3.5 8c-2.4-2.3-3.5-5-3.5-8s1.1-5.7 3.5-8z" /></>,
  'chevron-down': <path d="M6.5 9.5 12 15l5.5-5.5" />,
  info: <><circle cx="12" cy="12" r="8" /><path d="M12 11v5" /><path d="M12 7.8h0" /></>,
  warning: <><path d="M12 4.5 20.5 19h-17z" /><path d="M12 10v4" /><path d="M12 16.8h0" /></>,
  minus: <path d="M6 12h12" />,
  plus: <><path d="M6 12h12" /><path d="M12 6v12" /></>,
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof ICONS;
export const ICON_NAMES = Object.keys(ICONS) as IconName[];
