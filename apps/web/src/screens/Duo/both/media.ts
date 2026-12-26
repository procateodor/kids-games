/*
 * Every style that asks how large the window is, asked of one half of it. The games' styles were made for a whole screen
 * (`short:`, `sm:`, `landscape:`, 5vw, the notch), and two games each have a half. Both halves are of one size, and while
 * they stand nothing else is on the page, so the page's own style sheets are read once and what they say of the window
 * is said of the half: a question about its size is answered (true or false), `vw` and `vh` are parts of the half's
 * width and height, the notch's insets may be told by each half (`--inset-…`). Whatever else a question asks (a dark
 * theme, a finger or a mouse) is left to the browser. `window.matchMedia` is asked the same way. All is put back after.
 *
 * (Two frames, each with a window of its own, would have answered this by themselves; why not: DECISIONS.md D-264.)
 */

/** What is always so, and never, in place of a question that has its answer. */
const YES = '(min-width: 0px)';
const NO = '(max-width: 0px)';

const px = (value: string): number => {
  const [, n, unit] = /^(-?[\d.]+)([a-z]*)$/.exec(value.trim()) ?? [];
  // (a rem in a question about the window is the browser's own 16 px, whatever the page's text size)
  return Number(n) * (unit === 'rem' || unit === 'em' ? 16 : 1);
};

const CALLS: Record<string, (a: number, b: number) => boolean> = {
  '<': (a, b) => a < b, '>': (a, b) => a > b, '<=': (a, b) => a <= b, '>=': (a, b) => a >= b, '=': (a, b) => a === b,
};

/** A media query with every question about the window's size answered for a window `w` wide and `h` high. */
export function forSize(query: string, w: number, h: number): string {
  return query.replace(/\(([^()]+)\)/g, (whole, inside: string) => {
    const text = inside.trim();
    const say = (is: boolean) => (is ? YES : NO);
    const named = /^(min-|max-)?(width|height|orientation)\s*:\s*(.+)$/.exec(text);
    if (named) {
      const [, bound, what, value] = named;
      if (what === 'orientation') return say(value === (w > h ? 'landscape' : 'portrait'));
      const [size, limit] = [what === 'width' ? w : h, px(value!)];
      return say(bound === 'min-' ? size >= limit : bound === 'max-' ? size <= limit : size === limit);
    }
    // (width >= 48rem), (30rem <= height < 60rem)
    const parts = text.split(/(<=|>=|<|>|=)/).map((part) => part.trim());
    const asked = parts.findIndex((part) => part === 'width' || part === 'height');
    if (asked < 0 || parts.length < 3) return whole;
    const values = parts.map((part, i) => (i % 2 ? 0 : part === 'width' ? w : part === 'height' ? h : px(part)));
    return say(parts.every((part, i) => i % 2 === 0 || CALLS[part]!(values[i - 1]!, values[i + 1]!)));
  });
}

const UNIT = /(-?\d*\.?\d+)[dsl]?v(w|h|min|max)\b/g;
const INSET = /env\(\s*safe-area-inset-(top|right|bottom|left)\s*(?:,[^()]*)?\)/g;
/** A style's value with the window's own units and insets as those of a half. */
export const forHalf = (value: string): string => value
  .replace(UNIT, (_, n: string, of: string) => `calc(var(--half-${of}) * ${Number(n)})`)
  .replace(INSET, (whole, edge: string) => `var(--inset-${edge}, ${whole})`);

type Undo = () => void;

/** The rules of a sheet, and those within them, answered for a half; how to put each back goes to `undo`. */
function rewrite(rules: CSSRuleList, w: number, h: number, undo: Undo[]): void {
  for (const rule of Array.from(rules)) {
    if (rule instanceof CSSMediaRule) {
      const was = rule.media.mediaText;
      const now = forSize(was, w, h);
      if (now !== was) { rule.media.mediaText = now; undo.push(() => { rule.media.mediaText = was; }); }
    }
    const { style } = rule as Partial<CSSStyleRule>;
    // (most rules have no such value: the whole text is looked at once)
    if (style && /\dv[whm]|\d[dsl]v|safe-area/.test(style.cssText)) {
      for (const name of Array.from(style)) {
        const was = style.getPropertyValue(name);
        const now = forHalf(was);
        if (now === was) continue;
        const loud = style.getPropertyPriority(name);
        style.setProperty(name, now, loud);
        undo.push(() => style.setProperty(name, was, loud));
      }
    }
    const inner = (rule as Partial<CSSGroupingRule>).cssRules;
    if (inner?.length) rewrite(inner, w, h, undo);
  }
}

/** A question put to `window.matchMedia` while the halves stand: answered for a half, and told anew when it changes its size. */
class Asked extends EventTarget implements MediaQueryList {
  onchange: MediaQueryList['onchange'] = null;
  private real: MediaQueryList;
  private was: boolean;
  private readonly tell = () => this.look();
  constructor(readonly media: string, private readonly ask: (query: string) => MediaQueryList) {
    super();
    this.real = ask(media);
    this.was = this.real.matches;
    this.real.addEventListener('change', this.tell);
  }
  get matches() { return this.real.matches; }
  /** The half has another size, or is a whole window again. */
  again() { this.real.removeEventListener('change', this.tell); this.real = this.ask(this.media); this.real.addEventListener('change', this.tell); this.look(); }
  private look() {
    if (this.real.matches === this.was) return;
    this.was = this.real.matches;
    const event = Object.assign(new Event('change'), { matches: this.was, media: this.media });
    this.dispatchEvent(event);
    this.onchange?.call(this, event as unknown as MediaQueryListEvent);
  }
  addListener(hear: ((e: MediaQueryListEvent) => void) | null) { this.addEventListener('change', hear as EventListener | null); }
  removeListener(hear: ((e: MediaQueryListEvent) => void) | null) { this.removeEventListener('change', hear as EventListener | null); }
}

let size: readonly [number, number] | null = null;
let undo: Undo[] = [];
let done = new WeakSet<CSSStyleSheet>();
let real: typeof window.matchMedia | null = null;
let sheets: MutationObserver | null = null;
/**
 * One answer for each question, kept from round to round: the browser keeps whatever listens to it for as long as the page
 * lives, and with an answer for each time it was asked there were a hundred more after every match.
 */
const asked = new Map<string, Asked>();
/** Whose answers they are. */
let own: typeof window.matchMedia | null = null;

function read(): void {
  if (!size) return;
  for (const sheet of Array.from(document.styleSheets)) {
    if (done.has(sheet)) continue;
    let rules: CSSRuleList;
    // (a sheet that is still on its way, or not the page's own, cannot be read)
    try { rules = sheet.cssRules; } catch { continue; }
    if (!rules.length) continue;
    done.add(sheet);
    rewrite(rules, ...size, undo);
  }
}
function putBack(): void {
  for (const back of undo.reverse()) back();
  undo = [];
  done = new WeakSet();
}

/** The page's styles as for a window of this size, from now on; null: as for the whole window again. */
export function fitMedia(next: readonly [w: number, h: number] | null): void {
  if (typeof window.matchMedia !== 'function' || (next?.[0] === size?.[0] && next?.[1] === size?.[1])) return;
  putBack();
  size = next;
  const root = document.documentElement.style;
  if (size) {
    const [w, h] = size;
    for (const [of, n] of [['w', w], ['h', h], ['min', Math.min(w, h)], ['max', Math.max(w, h)]] as const) root.setProperty(`--half-${of}`, `${n / 100}px`);
    if (!real) {
      if (own !== window.matchMedia) asked.clear();
      const browser = own = real = window.matchMedia;
      const ask = (query: string) => browser.call(window, size ? forSize(query, ...size) : query);
      window.matchMedia = (query) => {
        let answer = asked.get(query);
        if (!answer) asked.set(query, answer = new Asked(query, ask));
        return answer;
      };
      // (a panel's own styles come with it, and may come late)
      sheets = new MutationObserver((changes) => {
        read();
        for (const { addedNodes } of changes) for (const node of Array.from(addedNodes)) if (node instanceof HTMLLinkElement) node.addEventListener('load', read, { once: true });
      });
      sheets.observe(document.head, { childList: true });
    }
    read();
  } else {
    for (const of of ['w', 'h', 'min', 'max']) root.removeProperty(`--half-${of}`);
    sheets?.disconnect();
    if (real) window.matchMedia = real;
    real = sheets = null;
  }
  for (const answer of [...asked.values()]) answer.again();
}
