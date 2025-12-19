import { test, expect } from '@playwright/test';

test.describe('Timing and Synchronization Issues', () => {
  test('should fail - element appears after timeout', async ({ page }) => {
    await page.goto('https://the-internet.herokuapp.com/dynamic_loading/1');

    await page.click('button');

    // This will fail because default timeout is too short
    await expect(page.locator('#finish')).toBeVisible({ timeout: 2000 });
  });

  test('should fail - animation not complete', async ({ page }) => {
    await page.goto('https://the-internet.herokuapp.com/dynamic_loading/2');

    await page.click('button');

    // Trying to interact before element is ready
    await page.locator('#finish').click({ timeout: 1000 });
  });

  test('should fail - race condition with multiple requests', async ({ page }) => {
    await page.goto('https://www.saucedemo.com/');

    // Intentionally creating race condition
    await Promise.all([
      page.fill('#user-name', 'standard_user'),
      page.fill('#password', 'secret_sauce'),
      page.click('#login-button'), // Clicking before fields are filled
    ]);

    await expect(page).toHaveURL(/inventory/);
  });

  test('should fail - stale element reference', async ({ page }) => {
    await page.goto('https://the-internet.herokuapp.com/add_remove_elements/');

    await page.click('button');
    const element = page.locator('.added-manually').first();

    // Remove and try to interact with stale reference
    await page.click('.added-manually >> text=Delete');
    await element.click();
  });
});
