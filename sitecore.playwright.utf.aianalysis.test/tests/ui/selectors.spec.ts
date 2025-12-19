import { test, expect } from '@playwright/test';

test.describe('Selector and Locator Issues', () => {
  test('should fail - incorrect CSS selector', async ({ page }) => {
    await page.goto('https://www.saucedemo.com/');

    // Wrong class name
    await page.fill('.username-field', 'standard_user');
    await page.fill('.password-field', 'secret_sauce');
    await page.click('.submit-button');
  });

  test('should fail - incorrect XPath', async ({ page }) => {
    await page.goto('https://the-internet.herokuapp.com/login');

    // Incorrect XPath
    await page.fill('//input[@name="user"]', 'tomsmith');
    await page.fill('//input[@name="pass"]', 'SuperSecretPassword!');
    await page.click('//button[@type="submit"]');
  });

  test('should fail - ambiguous selector matches multiple elements', async ({ page }) => {
    await page.goto('https://the-internet.herokuapp.com/tables');

    // This selector matches multiple cells
    await expect(page.locator('td')).toHaveText('John');
  });

  test('should fail - selector for dynamic ID', async ({ page }) => {
    await page.goto('https://the-internet.herokuapp.com/dynamic_content');

    // Using hardcoded ID that changes on refresh
    await page.reload();
    await expect(page.locator('#content-123')).toBeVisible();
  });

  test('should fail - incorrect text selector', async ({ page }) => {
    await page.goto('https://the-internet.herokuapp.com/');

    // Text doesn't match exactly
    await page.click('text="Form Authentication"'); // Has "Form" not exact match
    await expect(page).toHaveURL(/login/);
  });
});
