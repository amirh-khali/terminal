import { test, expect } from '@playwright/test';

test.describe('Basic Commands', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/terminal');
    await page.locator('.full #command-input').fill('clear');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(100);
  });

  test('should display banner on load', async ({ page }) => {
    await page.goto('/terminal');
    const banner = await page.locator('.full').textContent();
    expect(banner).toContain('Type \'help\' to see list of available commands.');
  });

  test('should show help command output', async ({ page }) => {
    await page.locator('.full #command-input').fill('help');
    await page.keyboard.press('Enter');

    await expect(page.locator('.full')).toContainText('Available commands:');
    await expect(page.locator('.full')).toContainText('cowsay    - configurable speaking cow');
    await expect(page.locator('.full')).toContainText('[tab]     trigger completion');
  });

  test('should echo text', async ({ page }) => {
    await page.locator('.full #command-input').fill('echo hello world');
    await page.keyboard.press('Enter');

    await expect(page.locator('.full')).toContainText('hello world');
  });

  test('should show current date', async ({ page }) => {
    await page.locator('.full #command-input').fill('date');
    await page.keyboard.press('Enter');

    const output = await page.locator('.full').textContent();
    expect(output).toMatch(/\d{1,2}\/\d{1,2}\/\d{4}/);
  });

  test('should show whoami output', async ({ page }) => {
    await page.locator('.full #command-input').fill('whoami');
    await page.keyboard.press('Enter');

    await expect(page.locator('.full')).toContainText('guest');
  });

  test('should clear history', async ({ page }) => {
    await page.locator('.full #command-input').fill('echo test');
    await page.keyboard.press('Enter');

    await expect(page.locator('.full')).toContainText('test');

    await page.locator('.full #command-input').fill('clear');
    await page.keyboard.press('Enter');

    const output = await page.locator('.full').textContent();
    expect(output).not.toContain('test');
  });

  test('should show vim suggestion', async ({ page }) => {
    await page.locator('.full #command-input').fill('vim');
    await page.keyboard.press('Enter');

    await expect(page.locator('.full')).toContainText('why use vim? try \'emacs\'');
  });

  test('should show emacs suggestion', async ({ page }) => {
    await page.locator('.full #command-input').fill('emacs');
    await page.keyboard.press('Enter');

    await expect(page.locator('.full')).toContainText('why use emacs? try \'vim\'');
  });

  test('should cancel the typed line with Ctrl+C', async ({ page }) => {
    const input = page.locator('.full #command-input');
    await input.fill('echo first');
    await page.keyboard.press('Enter');
    await input.fill('echo second');
    await page.keyboard.press('Control+c');

    await expect(page.locator('.full')).toContainText('echo second^C');
    await expect(input).toHaveValue('');
    await expect(page.locator('.full')).not.toContainText(/^second$/m);

    await page.keyboard.press('ArrowUp');
    await expect(input).toHaveValue('echo first');
  });

  test('should recall commands after clearing and reloading', async ({ page }) => {
    const input = page.locator('.full #command-input');
    for (const line of ['echo one', 'echo two', 'clear']) {
      await input.fill(line);
      await page.keyboard.press('Enter');
    }
    await page.keyboard.press('ArrowUp');
    await expect(input).toHaveValue('echo two');

    await page.reload();
    await input.click();
    await page.keyboard.press('ArrowUp');
    await expect(input).toHaveValue('echo two');
    await page.keyboard.press('ArrowUp');
    await expect(input).toHaveValue('echo one');
  });

  test('should colour only a recognised command word', async ({ page }) => {
    const input = page.locator('.full #command-input');
    const mirror = page.locator('.full [aria-hidden="true"]').last();
    // The mirror also holds the suggestion and the block cursor.
    const coloured = mirror.locator('span:not(.dim):not(.cursor)');

    await input.fill('theme set dracula');
    await expect(mirror).toHaveText('theme set dracula');
    await expect(coloured).toHaveText('theme');

    await input.fill('foo bar');
    await expect(mirror).toHaveText('foo bar');
    await expect(coloured).toHaveCount(0);

    await page.keyboard.press('Enter');
    await expect(page.locator('.full p.px-2').last()).toHaveText('foo bar');
    await expect(page.locator('.full p.px-2').last().locator('span')).toHaveCount(0);
  });

  test('should handle unknown command', async ({ page }) => {
    await page.locator('.full #command-input').fill('unknowncommand');
    await page.keyboard.press('Enter');

    await expect(page.locator('.full')).toContainText('unknowncommand: command not found');
  });

  test('should handle empty command', async ({ page }) => {
    await page.keyboard.press('Enter');

    const main = await page.locator('.full').textContent();
    expect(main).not.toContain('command not found');
  });
});
