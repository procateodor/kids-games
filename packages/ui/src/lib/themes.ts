/**
 * The brand themes (D-126). Apply one with `data-brand` on <html> (or any element, to preview it inside another);
 * light and dark come from the `.dark` class, independently. `poiana` is the default.
 */
export const THEMES = [
  { id: 'poiana', name: 'Poiana', blurb: 'Pajiștea: verde crud și albastru de cer.', swatches: ['#58cc02', '#1cb0f6', '#ffc800'] },
  { id: 'marea', name: 'Marea', blurb: 'Marea: turcoaz și indigo, nopți bleumarin, câteva bule.', swatches: ['#12bfa0', '#6d7bff', '#ffc800'] },
  { id: 'cosmos', name: 'Cosmos', blurb: 'Spațiul: violet electric și cyan, nopți cu stele.', swatches: ['#7859f7', '#12b4dc', '#0c0a22'] },
  { id: 'caiet', name: 'Caiet', blurb: 'Caietul: cerneală albastră și mov, scris de mână, nopți de tablă.', swatches: ['#3a66e0', '#8a5ee8', '#c3b8a4'] },
  { id: 'bomboane', name: 'Bomboane', blurb: 'Cofetăria: gumă roz și zmeură albastră, ornamente, nopți de ciocolată.', swatches: ['#f2509f', '#14b0e3', '#7a4a3a'] },
] as const;

export type ThemeId = (typeof THEMES)[number]['id'];
export const DEFAULT_THEME: ThemeId = 'poiana';

/**
 * Run a theme change (brand or light/dark) with transitions off for one frame. Otherwise every control with a colour
 * transition animates its own fade at once, thousands on a big page, and the page stalls.
 */
export function switchWithoutTransitions(change: () => void, root: HTMLElement = document.documentElement) {
  root.classList.add('theme-switching');
  change();
  void root.offsetHeight; // apply the new colours now, while transitions are off
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('theme-switching')));
}

/** Apply a brand theme to the page (or to any element). */
export function setBrandTheme(id: ThemeId, root: HTMLElement = document.documentElement) {
  if (root.dataset.brand === id) return;
  switchWithoutTransitions(() => { root.dataset.brand = id; }, root);
}

export function isThemeId(value: unknown): value is ThemeId {
  return THEMES.some((t) => t.id === value);
}
