import { expect, type Page } from '@playwright/test';

/** Answers the adults' gate as a grown-up would: the product, on its number keys. */
export async function passGate(page: Page): Promise<void> {
  const q = page.getByTestId('gate-question');
  await expect(q).toBeVisible();
  for (const d of String(Number(await q.getAttribute('data-a')) * Number(await q.getAttribute('data-b')))) await page.getByRole('button', { name: d, exact: true }).click();
  await page.getByRole('button', { name: /^(Continuă|Continue)$/ }).click();
}
