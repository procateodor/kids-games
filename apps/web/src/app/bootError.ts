import { getI18n } from '@/platform/i18n/init';

/** Romanian, for a start that failed before the translations loaded. */
const FALLBACK = { crash: 'Hopa, ceva n-a mers.', reload: 'Reîncarcă pagina' };

/**
 * The app could not start (the router or the translations threw before React mounted): a plain message and a reload
 * button in `#root`, without React, so the child is never left on a blank or frozen page. The words come from the
 * translations when they loaded, in Romanian otherwise.
 */
export function showBootError(error: unknown, root: HTMLElement | null = document.getElementById('root')): void {
  console.error('[poiana] start failed', error);
  if (!root) return;
  let words = FALLBACK;
  try {
    const i18n = getI18n();
    words = { crash: i18n.t('shell:error.crash'), reload: i18n.t('shell:error.reload') };
  } catch { /* not initialised: Romanian */ }
  const box = document.createElement('div');
  box.setAttribute('role', 'alert');
  box.dataset.testid = 'boot-error';
  Object.assign(box.style, {
    display: 'grid', placeContent: 'center', justifyItems: 'center', gap: 'var(--space-4, 16px)', minHeight: '100dvh',
    padding: 'var(--space-5, 24px)', textAlign: 'center', background: 'var(--surface-page)', color: 'var(--text-primary)',
    font: 'var(--type-body-lg, 700 22px/1.5 sans-serif)',
  });
  const text = document.createElement('p');
  text.style.margin = '0';
  text.textContent = words.crash;
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = words.reload;
  Object.assign(button.style, {
    minHeight: '56px', padding: '0 var(--space-5, 24px)', borderRadius: 'var(--r-pill, 999px)', border: '0',
    background: 'var(--action-face)', color: 'var(--action-label)', font: 'inherit', fontWeight: '700', cursor: 'pointer',
  });
  button.addEventListener('click', () => location.reload());
  box.append(text, button);
  root.replaceChildren(box);
}
