import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { auditTargets, type AuditedTarget } from './auditTargets';

/**
 * Development only, `?reach=1` (doc 13 Phase 8 task 5): shades the stage above y 380 and outlines every control
 * with its class and hit area; anything that breaks the reach rule or the size table is drawn in red.
 */
export default function ReachOverlay() {
  const [state, setState] = useState<{ box: DOMRect | null; targets: AuditedTarget[]; violations: string[] }>({ box: null, targets: [], violations: [] });
  useEffect(() => {
    const tick = () => {
      const stage = document.querySelector<HTMLElement>('[data-testid="stage"]');
      setState({ box: stage?.getBoundingClientRect() ?? null, ...auditTargets() });
    };
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, []);
  const { box, targets, violations } = state;
  if (!box) return null;
  const k = box.width / 1600;
  const px = (v: number) => v * k;
  return createPortal(
    <div data-testid="reach-overlay" data-violations={violations.length} title={violations.join('\n')}
      style={{ position: 'fixed', left: box.left, top: box.top, width: box.width, height: box.height, pointerEvents: 'none', zIndex: 9999 }}>
      <div style={{ position: 'absolute', left: 0, top: 0, right: 0, height: px(380), background: 'rgba(40, 20, 120, 0.18)', borderBottom: '2px dashed #4b2bd6' }} />
      {targets.map((t, i) => (
        <div key={i} style={{
          position: 'absolute', left: px(t.x - t.hit), top: px(t.y - t.hit), width: px(t.w + 2 * t.hit), height: px(t.h + 2 * t.hit),
          outline: `2px ${t.cls === 'teacher' ? 'dotted' : 'solid'} ${t.problem ? '#d00' : t.cls === 'teacher' ? '#4b2bd6' : '#0a7'}`,
          background: t.problem ? 'rgba(220, 0, 0, 0.15)' : undefined,
        }} title={t.problem ?? t.cls} />
      ))}
      <div style={{ position: 'absolute', left: 8, bottom: 8, font: '600 14px/1.2 system-ui', background: '#fff', color: violations.length ? '#a00' : '#064', padding: '4px 8px', borderRadius: 6 }}>
        reach: {targets.length} controls, {violations.length} problem(s)
      </div>
    </div>,
    document.body,
  );
}
