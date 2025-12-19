import { test, expect } from '@playwright/test';

test.describe('Assertion Failures', () => {
  test('should fail - incorrect text content', async ({ page }) => {
    await page.goto('https://the-internet.herokuapp.com/');

    const heading = page.locator('h1');
    await expect(heading).toHaveText('Incorrect Heading Text');
  });

  test('should fail - element not visible', async ({ page }) => {
    await page.goto('https://the-internet.herokuapp.com/login');

    // Element exists but is not visible
    await expect(page.locator('.hidden-element')).toBeVisible();
  });

  test('should fail - incorrect element count', async ({ page }) => {
    await page.goto('https://the-internet.herokuapp.com/tables');

    const rows = page.locator('table#table1 tbody tr');
    await expect(rows).toHaveCount(100); // Expecting 100 rows
  });

  test('should fail - incorrect attribute value', async ({ page }) => {
    await page.goto('https://the-internet.herokuapp.com/login');

    await expect(page.locator('#username')).toHaveAttribute('type', 'email');
  });

  test('should fail - incorrect CSS property', async ({ page }) => {
    await page.goto('https://the-internet.herokuapp.com/');

    await expect(page.locator('h1')).toHaveCSS('color', 'rgb(255, 0, 0)');
  });

  test('should fail - element enabled check', async ({ page }) => {
    await page.goto('https://the-internet.herokuapp.com/dynamic_controls');

    await expect(page.locator('input[type="text"]')).toBeEnabled();
  });

  test('should fail - checkbox checked state', async ({ page }) => {
    await page.goto('https://the-internet.herokuapp.com/checkboxes');

    await expect(page.locator('input[type="checkbox"]').first()).toBeChecked();
  });
});
