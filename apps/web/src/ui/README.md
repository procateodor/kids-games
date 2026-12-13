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
  local custom properties are named `--_name`. Not allowed (browser floor Chrome 109, Firefox 115, Safari 15.6):
  `color-mix`, `@property`, container queries, `@starting-style`, view transitions, `light-dark()`, `:has()` without a
  fallback.
- **Themes and modes:** every component works in `light`, `dark` and `contrast` (`html[data-theme]`), under reduced
  motion (`html[data-reduced-motion='true']`) and in classroom mode (`html[data-classroom='true']`, child targets 72 px).
- **Targets:** anything a child can reach is at least `--tap-min` (56 px); adult-only controls may use the small size
  (44 px).
- **Words** come from `packages/i18n` (Romanian and English in step); components take strings as props.
- **The landing loads first:** what it imports counts against the 230 kB initial budget. That is why the sign-up pill
  is `PillField` (native elements) and not `TextField` (react-aria), and why `Section`/`Overline` live in
  `page/Section.tsx`, apart from `Page` and its sky cap.

## Catalogue

| Area | Components |
|---|---|
| Actions | `Button` (primary, secondary, quiet, destructive, success, sun, glass; lg, md, sm; `icon`, `iconEnd`), `IconButton`, `ButtonLink` (navigation drawn as a button), `TextLink`, `PlayPauseButton`, `Keypad` |
| Header and navigation | `AppHeader`, `Pill` (`PillGroup`, `PillButton`, `PillLink`, `PillSwitch`: the frosted pill of every header control), `SectionLink`, `Tabs` (glass or paper; `fill="phone"`), `PageDots`, `SkipLink` |
| Choices | `SegmentedControl` (`layout="stacked"`), `Switch`, `Slider`, `ThemeSwitch`, `LanguageSwitch`, `MotionSwitch`, `FilterBar`, `Chip` / `FilterChip` |
| Forms | `forms/TextField` (boxed, adults), `forms/PillField` (the landing's sign-up pill), `adult/ChoiceList`, `adult/ConsentCheckbox`, `adult/formBindings` |
| Content | `Card` (slab, paper, glass), `SlabTile` (the game tile), `Panel` (titled section of an adult page, `tone="danger"`), `page/Page`, `page/Section`, `Overline`, `MetaList`, `Ribbon`, `IconTile`, `MascotDisc`, `Callout`, `DataTable`, `LevelTable`, `Disclosure` |
| Feedback | `Banner` (info, warning, success, error), `adult/ErrorBanner`, `Toast` / `toastStore`, `Loader` (paper, glass), `EmptyState`, `ErrorPanel`, `OfflineBadge`, `SyncStatusBadge`, `ProgressBar` / `ProgressDots` |
| Overlays | `overlays/Modal` and `Sheet`, `overlays/Menu`, lazy versions in `lazy.tsx` |
| Game progress | `LevelNode`, `LockBadge`, `Sticker`, `TroubleList`, `stickers/*` |
| Scenery | `scenery/SkyCap`, `scenery/Hills`, `scenery/HillDisc`, `scenery/MascotHead`, `scenery/ChildHand`, `scenery/motion` (`useInView`, `useTilt`, `useStagedMount`), `scenery/glass.module.css` |
| Icons | `icons/Icon` with the names in `icons/paths.tsx` (one stroke style; add a name there instead of drawing an svg in a screen) |

## Adding a component

1. Look here first: most needs are a variant of an existing component (a size, a tone, a layout). Add the option,
   keep the existing callers working, and add it to the component's story.
2. A new component gets its own `Name.tsx` and `Name.module.css`, a doc comment saying what it is for and where it is
   used, and a story titled `Library/<Name>`.
3. Keep the APIs alike: `size` for sizes, `tone` for colour meaning, `variant` for a different form of the same
   component, `className` on the outer element, `data-*` passed through for tests.
