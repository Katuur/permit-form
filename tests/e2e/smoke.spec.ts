import { test, expect } from '@playwright/test';

test('app shell loads with the test-build banner and noindex', async ({ page }) => {
  await page.goto('./');
  await expect(page).toHaveTitle(/test build/i);
  await expect(page.getByTestId('test-banner')).toContainText('not an official District of West Vancouver service');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});

test('parcel snapshot is served under the base path', async ({ request }) => {
  const res = await request.get('data/address-index.json');
  expect(res.ok()).toBe(true);
  const body = await res.json();
  expect(body.format).toBe('dwv-address-index/1');
});
