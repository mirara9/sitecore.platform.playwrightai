import { test, expect } from '@playwright/test';

test.describe('Form Interaction Issues', () => {
  test('should fail - form validation error', async ({ page }) => {
    await page.goto('https://the-internet.herokuapp.com/login');

    // Submit without filling required fields
    await page.click('button[type="submit"]');

    await expect(page).toHaveURL(/secure/);
  });

  test('should fail - dropdown selection', async ({ page }) => {
    await page.goto('https://the-internet.herokuapp.com/dropdown');

    await page.selectOption('#dropdown', 'Option 3'); // Only has Option 1 and 2

    await expect(page.locator('#dropdown')).toHaveValue('3');
  });

  test('should fail - file upload', async ({ page }) => {
    await page.goto('https://the-internet.herokuapp.com/upload');

    await page.setInputFiles('#file-upload', 'nonexistent-file.pdf');
    await page.click('#file-submit');

    await expect(page.locator('#uploaded-files')).toContainText('nonexistent-file.pdf');
  });

  test('should fail - radio button selection', async ({ page }) => {
    await page.goto('https://the-internet.herokuapp.com/checkboxes');

    // Trying to select non-existent radio button
    await page.check('input[value="radio3"]');

    await expect(page.locator('input[value="radio3"]')).toBeChecked();
  });

  test('should fail - date picker', async ({ page }) => {
    await page.goto('https://the-internet.herokuapp.com/');

    // Assuming there's a date picker
    await page.fill('input[type="date"]', 'invalid-date-format');

    await expect(page.locator('input[type="date"]')).toHaveValue('2024-01-01');
  });
});
