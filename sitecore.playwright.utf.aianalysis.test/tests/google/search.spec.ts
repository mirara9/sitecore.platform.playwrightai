import { test, expect } from '@playwright/test';

test.describe('Google Search Tests', () => {
  test('should load Google homepage successfully', async ({ page }) => {
    await page.goto('https://www.google.com');
    await expect(page).toHaveTitle(/Google/);

    // Verify search box is visible
    const searchBox = page.locator('textarea[name="q"]');
    await expect(searchBox).toBeVisible();
  });

  test('should fail - search for non-existent element', async ({ page }) => {
    await page.goto('https://www.google.com');

    // This will fail - looking for an element that doesn't exist
    const nonExistentButton = page.locator('button[data-test="this-does-not-exist"]');
    await expect(nonExistentButton).toBeVisible({ timeout: 5000 });
  });

  test('should fail - incorrect title assertion', async ({ page }) => {
    await page.goto('https://www.google.com');

    // This will fail - asserting wrong title
    await expect(page).toHaveTitle('Facebook - Log In or Sign Up');
  });
});
