import { test, expect } from '@playwright/test';

test.describe('REST API Tests', () => {
  test('should fail - API returns 404', async ({ request }) => {
    const response = await request.get('https://jsonplaceholder.typicode.com/posts/999999');

    expect(response.status()).toBe(200);
    expect(response.ok()).toBeTruthy();
  });

  test('should fail - API timeout', async ({ request }) => {
    // This will timeout
    const response = await request.get('https://httpstat.us/200?sleep=10000', {
      timeout: 3000
    });

    expect(response.ok()).toBeTruthy();
  });

  test('should fail - invalid JSON response', async ({ request }) => {
    const response = await request.get('https://httpstat.us/200');
    const data = await response.json();

    expect(data.userId).toBeDefined();
    expect(data.title).toBe('expected title');
  });

  test('should fail - API returns wrong status code', async ({ request }) => {
    const response = await request.post('https://jsonplaceholder.typicode.com/posts', {
      data: {
        title: 'Test Post',
        body: 'Test Body',
        userId: 1
      }
    });

    // Expecting 200 but API returns 201
    expect(response.status()).toBe(200);
  });

  test('should fail - missing required response fields', async ({ request }) => {
    const response = await request.get('https://jsonplaceholder.typicode.com/users/1');
    const user = await response.json();

    expect(user.firstName).toBeDefined();
    expect(user.lastName).toBeDefined();
    expect(user.age).toBeGreaterThan(0);
  });

  test('should fail - API authentication error', async ({ request }) => {
    const response = await request.get('https://api.github.com/user', {
      headers: {
        'Authorization': 'Bearer invalid_token_12345'
      }
    });

    expect(response.status()).toBe(200);
    const data = await response.json();
    expect(data.login).toBeDefined();
  });

  test('should fail - incorrect request payload', async ({ request }) => {
    const response = await request.post('https://jsonplaceholder.typicode.com/posts', {
      data: {
        wrongField: 'value',
        anotherWrongField: 123
      }
    });

    const data = await response.json();
    expect(data.id).toBe(101);
    expect(data.title).toBeDefined();
  });
});
