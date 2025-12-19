import { test, expect } from '@playwright/test';

test.describe('Navigation Issues', () => {
  test('should fail - redirect to wrong URL', async ({ page }) => {
    await page.goto('https://the-internet.herokuapp.com/redirector');

    await page.click('#redirect');

    await expect(page).toHaveURL('https://expected-url.com/');
  });

  test('should fail - page not found', async ({ page }) => {
    const response = await page.goto('https://the-internet.herokuapp.com/nonexistent-page');

    expect(response?.status()).toBe(200);
  });

  test('should fail - multiple tabs handling', async ({ page, context }) => {
    await page.goto('https://the-internet.herokuapp.com/windows');

    const [newPage] = await Promise.all([
      context.waitForEvent('page'),
      page.click('a[href="/windows/new"]')
    ]);

    // Expecting new page URL to be different
    await expect(newPage).toHaveURL('https://example.com/');
  });

  test('should fail - back navigation', async ({ page }) => {
    await page.goto('https://the-internet.herokuapp.com/');
    await page.click('a[href="/login"]');
    await page.goBack();

    await expect(page).toHaveURL('https://the-internet.herokuapp.com/home');
  });

  test('should fail - iframe navigation', async ({ page }) => {
    await page.goto('https://the-internet.herokuapp.com/iframe');

    const frame = page.frameLocator('iframe');
    await frame.locator('body').fill('Test content');

    await expect(frame.locator('body')).toHaveText('Different content');
  });
});
