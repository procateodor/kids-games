import type { Page } from '@playwright/test';

/**
 * Text that does not fit (doc 14 §8.3): the page scrolls sideways; an element that clips (overflow other than
 * visible) holds more text than it shows; or the text of a control spills outside the control's box. Visually
 * hidden text and the painted stage art are not checked.
 */
export function textOverflows(page: Page, exempt: string[] = []): Promise<string[]> {
  return page.evaluate((exemptSel) => {
    const out: string[] = [];
    const name = (el: Element) => {
      const id = el.getAttribute('data-testid');
      const cls = typeof el.className === 'string' ? el.className.split(' ')[0] : '';
      return `${el.tagName.toLowerCase()}${id ? `[${id}]` : ''}${cls ? `.${cls}` : ''} „${(el.textContent ?? '').trim().slice(0, 40)}”`;
    };
    // (the root's own width, not the window's: a phone's window widens with whatever sticks out)
    if (document.documentElement.scrollWidth > document.documentElement.clientWidth + 1) out.push(`page scrolls sideways: ${document.documentElement.scrollWidth} > ${document.documentElement.clientWidth}`);
    const hidden = (el: Element) => {
      for (let e: Element | null = el; e; e = e.parentElement) {
        const cs = getComputedStyle(e);
        if (cs.display === 'none' || cs.visibility === 'hidden' || e.classList.contains('visually-hidden') || e.hasAttribute('hidden')) return true;
        if (cs.position === 'absolute' && cs.clip !== 'auto' && cs.clip !== '') return true;
      }
      return false;
    };
    const ownText = (el: Element) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim().length > 0);
    // inside a container that scrolls on purpose (a tab strip), content past the edge is reachable
    const inScroller = (el: Element) => {
      for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) { const o = getComputedStyle(e).overflowX; if (o === 'auto' || o === 'scroll') return true; }
      return false;
    };
    for (const el of document.querySelectorAll<HTMLElement>('body *')) {
      if (!ownText(el) || hidden(el) || exemptSel.some((x) => el.closest(x))) continue;
      const r = el.getBoundingClientRect();
      if (r.width <= 1 || r.height <= 1) continue;                     // empty, or visually hidden (clip-path)
      const cs = getComputedStyle(el);
      const clips = (cs.overflowX !== 'visible' && cs.overflowX !== 'auto' && cs.overflowX !== 'scroll') || (cs.overflowY !== 'visible' && cs.overflowY !== 'auto' && cs.overflowY !== 'scroll');
      // A line box can be shorter than the font's ascent plus descent (Baloo 2), which makes scrollHeight exceed
      // clientHeight by a few pixels with nothing hidden; a hidden line is at least half a line-height.
      const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.2;
      if (clips && (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + lh / 2)) out.push(`clipped: ${name(el)} (${el.scrollWidth}×${el.scrollHeight} in ${el.clientWidth}×${el.clientHeight})`);
      // text spilling out of the control or chip that contains it
      const box = el.closest('button, a, [role="tab"], [role="radio"], [role="switch"], label, th, td');
      if (box) {
        const range = document.createRange();
        range.selectNodeContents(el);
        const t = range.getBoundingClientRect();
        const b = box.getBoundingClientRect();
        if (t.width && (t.left < b.left - 1 || t.right > b.right + 1 || t.top < b.top - 1 || t.bottom > b.bottom + 1)) out.push(`spills out of ${box.tagName.toLowerCase()}: ${name(el)}`);
      }
      if (r.right > window.innerWidth + 1 && cs.position !== 'fixed' && !inScroller(el)) out.push(`past the right edge: ${name(el)}`);
    }
    return [...new Set(out)];
  }, exempt);
}

/**
 * Controls that run past the padding of the box that holds them while still inside the screen: „Șterge tot” touched the
 * edge of the filters' drawer on a phone, and nothing was cut, so `textOverflows` could not see it.
 */
export function controlsPastPadding(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const out: string[] = [];
    for (const el of document.querySelectorAll<HTMLElement>('button, a[href], input')) {
      const parent = el.parentElement!;
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      const box = getComputedStyle(parent);
      if (r.width <= 1 || r.height <= 1 || cs.position === 'absolute' || cs.position === 'fixed' || cs.visibility === 'hidden') continue;
      // placed past the edge on purpose, or in a strip that scrolls
      if (parseFloat(cs.marginRight) < 0 || ['inline', 'contents'].includes(box.display) || ['auto', 'scroll'].includes(box.overflowX)) continue;
      const edge = parent.getBoundingClientRect().right - parseFloat(box.paddingRight) - parseFloat(box.borderRightWidth);
      if (r.right > edge + 1.5) out.push(`past its box: ${el.tagName.toLowerCase()} „${(el.textContent ?? '').trim().slice(0, 40)}” (${Math.round(r.right)} > ${Math.round(edge)})`);
    }
    return [...new Set(out)];
  });
}
