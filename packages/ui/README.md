# @poiana/ui

Poiana's component library (DECISIONS.md D-125): Tailwind v4 with shadcn/ui conventions on Radix primitives, Motion for
micro-interactions, and the cast drawn as SVG.

- `src/styles/poiana.css` — tokens: palette ramps, light/dark semantic tokens, type scale, radii, motion, the press
  recipe (`pressable` + `face-*`, `slab-border`) and the base rules, which apply under `[data-ui]` (D-127). Two entries,
  for a CSS file processed by `@tailwindcss/vite`:
  - `@import '@poiana/ui/styles.css';` (`index.css`): a page that is all library. Tailwind with its global reset, every
    font and brand theme, every library class. Put `data-ui` on `<html>`.
  - `@import '@poiana/ui/embed.css';`: an app with screens of its own. No global reset (a reset scoped to `[data-ui]`
    instead), no source scan: add `@source` lines for your files and for the library files you use, and `data-ui` on
    the element that holds a part built with the library. Add `themes.css` only if you offer the brand themes.
- `src/components/<group>/` — components by group (actions, forms, overlays, learning), each with a barrel.
- `src/characters/` — the cast (`<Character who pose expression />`, `SpeechBubble`).
- Themes (D-126, `themes.css`): set `data-brand` to `poiana` (default), `marea`, `cosmos`, `caiet` or `bomboane` on `<html>`, or on any element to theme just that part;
  light/dark is the separate `.dark` class. `THEMES` (from `src/lib/themes.ts`) lists them with names and swatches. Switch with `setBrandTheme(id)` (and `switchWithoutTransitions` for light/dark): it turns transitions off for one
  frame, so a big page doesn't animate thousands of colour fades at once.
- `src/lib/cn.ts` — `cn()` (clsx + tailwind-merge aware of our tokens).

See every component, state and character in the runbook: `npm run dev --workspace apps/runbook` (http://localhost:5180).
Browser floor: Safari 16.4, Chrome 111, Firefox 128.

Previews of overlays (docs, galleries): use `DialogStatic`, `AlertDialogStatic`, `SheetStatic`, `PopoverStatic`,
`HoverCardStatic`, `TooltipStatic` and `DropdownMenuStatic`, never a live overlay held `open`. Radix keeps one stack of open
layers for the page, and a layer that never closes takes the Escape key and outside clicks meant for real dialogs,
selects and menus, leaving the page locked.
