import { lazy, Suspense, type ComponentProps } from 'react';
import type { ModalProps, SheetProps } from './overlays/Modal';

// The only way the shell opens an overlay (doc 20 §4.2): the primitives library stays out of the initial chunk.
const ModalImpl = lazy(() => import('./overlays/Modal').then((m) => ({ default: m.Modal })));
// sheets are vaul drawers (D-117), in a chunk of their own with vaul and Radix Dialog (pure: a build without a sheet has no use for it)
const SheetImpl = /* @__PURE__ */ lazy(() => import('./overlays/Drawer').then((m) => ({ default: m.Sheet })));
const MenuImpl = lazy(() => import('./overlays/Menu').then((m) => ({ default: m.Menu })));

export function LazyModal(props: ModalProps) {
  if (!props.open) return null;
  return <Suspense fallback={null}><ModalImpl {...props} /></Suspense>;
}
export function LazySheet(props: SheetProps) {
  if (!props.open) return null;
  return <Suspense fallback={null}><SheetImpl {...props} /></Suspense>;
}
export function LazyMenu(props: ComponentProps<typeof MenuImpl>) {
  return <Suspense fallback={<span style={{ display: 'inline-block', minWidth: 120 }} />}><MenuImpl {...props} /></Suspense>;
}
