import { test, expect } from '@playwright/test';

test.describe('Performance Tests', () => {
  test('should fail - page load exceeds threshold', async ({ page }) => {
    const startTime = Date.now();

    await page.goto('https://www.saucedemo.com/');

    const loadTime = Date.now() - startTime;

    // Expecting page to load in less than 500ms (will fail)
    expect(loadTime).toBeLessThan(500);
  });

  test('should fail - slow API response', async ({ page }) => {
    await page.goto('https://www.saucedemo.com/');

    const startTime = Date.now();

    await page.fill('#user-name', 'standard_user');
    await page.fill('#password', 'secret_sauce');
    await page.click('#login-button');

    await page.waitForURL(/inventory/);

    const responseTime = Date.now() - startTime;

    // Expecting login to complete in less than 200ms (will fail)
    expect(responseTime).toBeLessThan(200);
  });

  test('should fail - large DOM size impacts performance', async ({ page }) => {
    await page.goto('https://the-internet.herokuapp.com/large');

    const elementCount = await page.locator('*').count();

    // Expecting fewer than 100 elements (will fail with large page)
    expect(elementCount).toBeLessThan(100);
  });

  test('should fail - memory usage too high', async ({ page, context }) => {
    await page.goto('https://www.saucedemo.com/inventory.html');

    // Simulate memory-intensive operation
    await page.evaluate(() => {
      const largeArray = new Array(1000000).fill('data');
      return largeArray.length;
    });

    // Get memory metrics
    const metrics = await page.metrics();
    const jsHeapSize = metrics.JSHeapUsedSize;

    // Expecting less than 1MB heap usage (will likely fail)
    expect(jsHeapSize).toBeLessThan(1024 * 1024);
  });

  test('should fail - network payload too large', async ({ page }) => {
    const payloadSizes: number[] = [];

    page.on('response', response => {
      const length = response.headers()['content-length'];
      if (length) {
        payloadSizes.push(parseInt(length));
      }
    });

    await page.goto('https://www.saucedemo.com/');

    const totalSize = payloadSizes.reduce((a, b) => a + b, 0);

    // Expecting total payload under 50KB (may fail)
    expect(totalSize).toBeLessThan(50 * 1024);
  });

  test('should fail - too many network requests', async ({ page }) => {
    let requestCount = 0;

    page.on('request', () => {
      requestCount++;
    });

    await page.goto('https://www.saucedemo.com/inventory.html');
    await page.waitForLoadState('networkidle');

    // Expecting fewer than 5 requests (will likely fail)
    expect(requestCount).toBeLessThan(5);
  });
});
