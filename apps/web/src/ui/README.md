# Poiana component library (`src/ui`)

Every screen of the app is built from these components (D-104). They run on the app's own stack: CSS Modules, the
design tokens (semantic tokens only in CSS), and react-aria-components where an accessible primitive is needed. Every
component has a Storybook story; `npm run storybook` opens the catalogue, and `e2e-stories` checks every story with axe
in the three themes and both languages.

## Rules

- **Import each component from its own file** (`import { Button } from '@/ui/Button'`). There is no index file on
  purpose: each component carries its CSS module, and an index would pull every stylesheet into the landing's first
  bundle.
- **`ui` never imports from `screens`.** A piece two screens share moves here.
- **Styles:** semantic tokens only (`node scripts/check-token-usage.mjs`); palette colours only inline in TSX/SVG;
  local custom properties are named `--_name`. The browser floor is Chrome and Edge 111, Safari 16.4, Firefox 128
  (D-160), so `color-mix`, `@property`, container queries and `:has()` need no fallback. Newer than the floor, and
  so only as an addition that may be missing: `@starting-style`, view transitions, `light-dark()`.
- **Themes and modes:** every component works in `light`, `dark` and `contrast` (`html[data-theme]`), under reduced
  motion (`html[data-reduced-motion='true']`) and in classroom mode (`html[data-classroom='true']`, child targets 72 px).
- **Targets:** anything a child can reach is at least `--tap-min` (56 px); adult-only controls may use the small size
  (44 px).
- **Words** come from `packages/i18n` (Romanian and English in step); components take strings as props.
- **The landing loads first:** what it imports counts against the 230 kB initial budget. That is why the sign-up pill
  is `PillField` (native elements) and not `TextField` (react-aria), and why `Section`/`Overline` live in
  `page/Section.tsx`, apart from `Page` and its sky cap.

## One chunky style for everything you press (D-106 – D-113)

Every button and choice that *does* something is the same **chunky block** (`pressable.module.css`): a flat face with
round ends and a darker edge under it, which the face sinks onto when pressed. Buttons, icon buttons, links drawn as
buttons, tabs and filter choices, level stones, play discs, game tiles and interactive cards use it, with the same
sizes and the same press.

- **Only the bottom edge (D-108).** No line on the top and sides, no inner light. The edge is a shadow directly under
  the face, so it follows the whole rounded shape (a border tapers into the corners and looked cut off at the sides);
  `margin-bottom` keeps its room, so a neighbour never overlaps it. White faces (`neutral`) keep a light outline drawn
  inside them (`--_line`), so they stay visible on white.
- **Pressing moves nothing else:** the face moves down and the edge shrinks by the same amount, inside the room
  already kept; the layout never changes and nothing is clipped. Controls have no soft drop shadow; only floating
  layers (dialogs, sheets, menus, toasts, tooltips) keep one.
- **Button geometry (D-109).** One rule per size: face H, round icon slot S, inset (H − S) / 2, text padding P, gap
  P / 2: sm 44 / 32 / 6 / 20 / 10, md 56 / 40 / 8 / 24 / 12, lg 72 / 48 / 12 / 32 / 16 (glyphs 18, 22, 26). An icon
  sits in its slot (`Button` wraps it); with an icon, that side's padding is the inset. Icon-only: a circle of H.
- **Press and disabled (D-113).** Pressed, a block drops by its full depth and the edge is gone. Disabled is flat
  grey with no edge. Fields are typed into, not pressed: a plain border, no 3D bottom, a clear (×) button while filled.
- **White blocks have a border (D-112).** A 2 px light line on every side and a slightly thicker bottom in the same
  grey (`quiet-border` / `quiet-edge`), on buttons, tabs, tiles, fields and dropdowns, so they read on white overlays.
  Solid buttons keep only their darker bottom edge; their icon discs are white.
- **Surfaces (D-111, D-112).** Overlays are white. Glass controls reuse the navbar's pill classes (`Pill.module.css`) rather than copying its colours.
- **One state scheme per family (D-110).** Solid blocks: their own `*-face-hover`. White blocks: no outline, only the
  bottom edge; hover is a colour (`quiet-face-hover`). Glass (pills, play/pause, glass buttons and tabs): the violet
  tint (`selected-bg` / `selected-text`), pressed 0.94. Selections (tiles, chips, dropdown, picker rows):
  `quiet-face-hover`. Never `surface-raised` (cream) for a hover. Fields: filled, bottom edge only.
- **States from tokens (D-109).** `--face`, `--face-hover`, `--edge`, `--label` per variant (`action-face-hover`,
  `accent-face-hover`, `danger-face-hover`, `quiet-face-hover` + `quiet-border-hover`, `quiet-face-pressed`); hover
  never borrows the edge's colour.
- **Round ends, so a round icon fits (D-108):** buttons default to a pill (`--_r`). The `sun` button's icon sits in a
  white disc concentric with the round end: its inset from the left equals the gap above and below it (`.leading`,
  set by `Button` when it has `icon`). `icon` goes before the words and `iconEnd` after; both at the same size.
- **Not everything has the edge.** Glass (the header's grouped pills, glass buttons and tabs over scenery) is flat
  frost, pressed by shrinking. Tags and filter chips are flat pills with a line; a game tile's facts are one quiet line
  (`TagList variant="plain"`). **Setting choices are the grouped inset track** (`SegmentedControl material="inset"`):
  a sunken capsule of flat options, the chosen one a violet chip: a state, not an action. Fields (`TextField`,
  `PillField`) are white with a line and the white buttons' grey bottom edge; no glow, no lift on hover.
- **Rows never scroll sideways.** Tabs and choices wrap onto a second line; a button's label wraps (balanced) inside
  the button; `ButtonRow` lets the button with the longest label grow widest and wraps labels before the row overflows.
- **One size scale:** `sm` 44 px, `md` 56 px, `lg` 72 px of face, plus the edge (`--edge-sm/md/lg`: 4, 6, 8 px);
  classroom mode moves every control up a size.
- **Faces:** `neutral` (white with a light line; hover: the sunken grey), `chosen` (the violet block of the primary
  action: a chosen tab or filter, the current page, a switch that is on; hover: a little brighter), `glassFace`
  (frost; hover: a soft light), `destructive` (solid red, white words), `sun`, `success`.
- **The edge is one shade darker than the face**, like a button's: a game tile's edge is its face's next shade
  (`gameArt.edgeOf`), never a dark frame; the tile has no outline, so its picture runs edge to edge.
- On the game's stage the same block is drawn in stage units (`engine-kit/hud/StageButton`, `ChromeButton`).

## Catalogue

| Area | Components |
|---|---|
| Actions | `Badge` (a count; `Button`'s `badge` puts it on the corner), `ButtonRow` (buttons in one row that never overflows), `PlayDisc` (`md` on tiles, `lg` on the game page) and `PlayDiscButton` (the same disc as a real button: „Continuă”), `Button` (primary, secondary, quiet, destructive, success, sun, glass; lg, md, sm; `icon`, `iconEnd`), `IconButton`, `ButtonLink` (navigation drawn as a button), `TextLink`, `PlayPauseButton`, `Keypad` |
| Header and navigation | `TopBar` (the one top bar of the landing and every page), `AppHeader`, `Pill` (`PillGroup`, `PillButton`, `PillLink`, `PillSwitch`: the frosted pill of every header control), `SectionLink`, `Tabs` (glass or paper; `fill="phone"`), `PageDots` (`tone` page or scene), `SkipLink` |
| Choices | `ChoiceGrid` (tabular selection: tiles with an icon slot and a radio dot or check box; `multiple`; `columns` 1–3 or auto — settings and the filters sheet), `forms/Select` (a native dropdown drawn as our field), `SegmentedControl` (a radio group: chunky blocks for filters, `material="inset"` the grouped track for settings, `glass` over scenery; `width`, `fill`, `layout`), `Switch`, `Slider` (sunken track, violet fill, ringed knob, value badge, end glyphs), `ThemeSwitch`, `LanguageSwitch`, `MotionSwitch`, `FilterBar`, `Chip` (tones neutral, brand, success, retry, warning, info, `selected` = the chosen filter with its remove, `glass` = on scenery) / `FilterChip` / `ChipButton` (a flat paper control on a filter strip) |
| Settings | `SettingsSection` (a heading with a small glyph, one white card of rows divided by hairlines, an optional `footer`), `InfoList` (label and value pairs), `SettingsNote`; actions below the groups are full-width `Button`s |
| Forms | `adult/AdultScope` (marks an adults-only part and the dialogs it opens), `forms/TextField` (boxed, adults), `forms/PillField` (the landing's sign-up pill), `adult/ChoiceList`, `adult/ConsentCheckbox`, `adult/formBindings` |
| Content | `Flag` (a language's round flag badge), `Masonry` (tiles of different heights packed, DOM order kept; not used by the game grids, whose rows are equally tall, D-113), `Card` (slab, paper, glass), `SlabTile` (the game tile), `Panel` (titled section of an adult page, `tone="danger"`), `page/Page`, `page/Section`, `Overline`, `Tag` / `TagList` (flat labels: tones neutral, new, brand, info, success, warning, retry, sun, glass; soft or solid; `TagList variant="plain"` is one quiet line with middots), `IconTile`, `MascotDisc`, `Callout`, `DataTable`, `LevelTable`, `Disclosure` |
| Feedback | `Banner` (info, warning, success, error), `adult/ErrorBanner`, `Toast` / `toastStore` (our pill on sonner's stage: `toast/SonnerHost`, loaded with the first toast, D-117), `AnimatedNumber` (a number that rolls to its new value, NumberFlow, D-117), `Loader` (paper, glass), `EmptyState`, `ErrorPanel`, `OfflineBadge`, `SyncStatusBadge`, `ProgressBar` / `ProgressDots` |
| Overlays | `overlays/Modal` (Radix Dialog, one stack with the sheets, D-118), `overlays/Drawer` `Sheet` (a vaul drawer: bottom with a drag handle, right from 1024 px, D-117), `overlays/Menu`, lazy versions in `lazy.tsx`; `commands/CommandHost` and `commands/CommandPalette` (the adults' Ctrl/⌘+K palette, cmdk, D-117) |
| Game progress | `LevelNode` (`size` sm, md, lg; `material` slab to play, paper to point within a page, glass over the stage; `cue` ring or hand), `LockBadge`, `Sticker`, `TroubleList`, `stickers/*` |
| Scenery | `scenery/SkyCap`, `scenery/Hills`, `scenery/HillDisc`, `scenery/MascotHead`, `scenery/ChildHand`, `scenery/motion` (`useInView`, `useTilt`, `useStagedMount`), `scenery/glass.module.css` |
| Icons | `icons/Icon` with the names in `icons/paths.tsx` (one stroke style; add a name there instead of drawing an svg in a screen) |

## Adding a component

1. Look here first: most needs are a variant of an existing component (a size, a tone, a layout). Add the option,
   keep the existing callers working, and add it to the component's story.
2. A new component gets its own `Name.tsx` and `Name.module.css`, a doc comment saying what it is for and where it is
   used, and a story titled `Library/<Name>`.
3. Keep the APIs alike: `size` for sizes, `tone` for colour meaning, `variant` for a different form of the same
   component, `className` on the outer element, `data-*` passed through for tests.

## Third-party UI libraries (D-117)

sonner (toasts), vaul (sheets), Radix Dialog (`Modal`, D-118), cmdk (the command palette) and NumberFlow (`AnimatedNumber`) are used behind our own
components, never directly in screens, and each loads only when first used. They would write `<style>` tags, which the
Content-Security-Policy refuses: `build/noInjectedStyles` turns their injectors off, and the rules we use are our own
files, `ui/toast/sonner.css` and `ui/overlays/vaul.css`, written by `node scripts/vendor-ui-css.mjs` (run it after
updating sonner or vaul). Colours, radii and type always come from the tokens.

