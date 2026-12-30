import { uniqueUser } from '@repo/e2e-support';

import { expect, test } from './fixtures.js';

test.describe('Home page', () => {
  test.beforeEach(async ({ signIn }) => {
    await signIn(uniqueUser());
  });

  test('should display the home page', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('main')).toBeVisible();
    await expect(page.locator('main')).toContainText('Tableau de bord');
  });

  test('should display the sidebar', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('aside')).toBeVisible();
  });

  test('should display navigation links', async ({ page }) => {
    await page.goto('/');
    const nav = page.locator('aside nav');
    await expect(nav).toBeVisible();
    await expect(nav.locator('a[href="/"]')).toBeVisible();
  });

  test('should load everything from the application, fonts included', async ({ page }) => {
    const hosts = new Set<string>();
    page.on('request', (request) => {
      if (request.url().startsWith('http')) {
        hosts.add(new URL(request.url()).hostname);
      }
    });
    await page.goto('/history');
    await expect(page.locator('.ag-paging-panel')).toBeVisible();

    expect([...hosts]).toEqual(['localhost']);
    const loaded = await page.evaluate(() =>
      [...document.fonts].some(
        (font) => font.family.includes('Inter Variable') && font.status === 'loaded',
      ),
    );
    expect(loaded).toBe(true);
  });
});
