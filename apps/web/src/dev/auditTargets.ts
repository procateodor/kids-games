/**
 * The reach rule and the target sizes of doc 05 §7, measured on the live stage. Self-contained (no imports, no
 * closures) so that the end-to-end tests can pass it to `page.evaluate` as it is.
 *
 * Classes, from `data-target`; the hit area is the art grown by `data-hit` on every side:
 *  - primary: art ≥ 112 × 112, hit ≥ 136 × 136, top ≥ 380, hit area overlapping no other target's;
 *  - object: art ≥ 96 (smaller side), top ≥ 380;
 *  - exception: the documented exceptions (apples on a full or shared pan, 74), top ≥ 380;
 *  - teacher: art ≥ 64, hit ≥ 72, bottom ≤ 372.
 * With an overlay open (start gate, success overlay, teacher bar) only that layer is measured.
 */
export interface AuditedTarget { id: string; cls: string; x: number; y: number; w: number; h: number; hit: number; problem?: string }
export function auditTargets(): { targets: AuditedTarget[]; violations: string[] } {
  const stage = document.querySelector<HTMLElement>('[data-testid="stage"]');
  if (!stage) return { targets: [], violations: ['no stage'] };
  const box = stage.getBoundingClientRect();
  const k = box.width / 1600;
  const layer = document.querySelector<HTMLElement>('[data-testid="success-overlay"]')
    ?? document.querySelector<HTMLElement>('[data-testid="start-gate"]')?.parentElement
    ?? stage;
  const teacherOpen = document.querySelector('[data-testid="teacher-bar"]');
  const els = [...layer.querySelectorAll<HTMLElement>('[data-target]')].filter((el) => {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0 || getComputedStyle(el).visibility === 'hidden') return false;
    return !teacherOpen || el.closest('[data-testid="teacher-bar"]') || el.dataset.target === 'teacher';
  });
  const E = 0.5;
  const targets: AuditedTarget[] = els.map((el) => {
    const r = el.getBoundingClientRect();
    return {
      id: el.dataset.testid ?? el.getAttribute('aria-label') ?? el.tagName,
      cls: el.dataset.target!, hit: Number(el.dataset.hit ?? 0),
      x: (r.left - box.left) / k, y: (r.top - box.top) / k, w: r.width / k, h: r.height / k,
    };
  });
  const violations: string[] = [];
  const flag = (t: AuditedTarget, msg: string) => { t.problem = t.problem ? `${t.problem}; ${msg}` : msg; violations.push(`${t.id} (${t.cls}): ${msg}`); };
  const hitRect = (t: AuditedTarget) => ({ x: t.x - t.hit, y: t.y - t.hit, w: t.w + 2 * t.hit, h: t.h + 2 * t.hit });
  for (const t of targets) {
    const s = Math.min(t.w, t.h);
    const hr = hitRect(t);
    if (t.cls === 'primary') {
      if (s < 112 - E) flag(t, `art ${Math.round(t.w)}×${Math.round(t.h)} < 112`);
      if (Math.min(hr.w, hr.h) < 136 - E) flag(t, `hit ${Math.round(hr.w)}×${Math.round(hr.h)} < 136`);
    } else if (t.cls === 'object') { if (s < 96 - E) flag(t, `art ${Math.round(s)} < 96`); }
    else if (t.cls === 'exception') { if (s < 74 - E) flag(t, `art ${Math.round(s)} < 74`); }
    else if (t.cls === 'teacher') {
      if (s < 64 - E) flag(t, `art ${Math.round(s)} < 64`);
      if (Math.min(hr.w, hr.h) < 72 - E) flag(t, `hit < 72`);
    }
    if (t.cls === 'teacher' ? t.y + t.h > 372 + E : t.y < 380 - E) flag(t, t.cls === 'teacher' ? `bottom ${Math.round(t.y + t.h)} below 372` : `top ${Math.round(t.y)} above the reach line 380`);
  }
  const primaries = targets.filter((t) => t.cls === 'primary');
  for (const a of primaries) {
    const ha = hitRect(a);
    for (const b of targets) {
      if (a === b || b.cls === 'teacher') continue;
      const hb = hitRect(b);
      const ox = Math.min(ha.x + ha.w, hb.x + hb.w) - Math.max(ha.x, hb.x);
      const oy = Math.min(ha.y + ha.h, hb.y + hb.h) - Math.max(ha.y, hb.y);
      if (ox > E && oy > E && (b.cls !== 'primary' || a.id < b.id)) flag(a, `hit area overlaps ${b.id} by ${Math.round(ox)}×${Math.round(oy)}`);
    }
  }
  return { targets, violations };
}
