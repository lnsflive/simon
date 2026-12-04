import { test, expect } from '@playwright/test';
const colors = ['green', 'red', 'yellow', 'blue'];
async function observePlayback(page) {
  await page.evaluate(() => {
    window.observedSequence = [];
    new MutationObserver(records => {
      if (document.body.dataset.phase !== 'watching') return;
      for (const record of records) {
        if (record.target.classList.contains('is-lit') && !record.oldValue.includes('is-lit')) window.observedSequence.push(record.target.dataset.pad);
      }
    }).observe(document.getElementById('board'), { subtree: true, attributes: true, attributeFilter: ['class'], attributeOldValue: true });
  });
}
async function inputSequence(page) {
  await expect(page.locator('body')).toHaveAttribute('data-phase', 'input', { timeout: 15000 });
  const sequence = await page.evaluate(() => window.observedSequence.splice(0));
  await page.locator('.hub').click();
  await expect(page.locator('#detail')).toHaveText(`0 of ${sequence.length} colors entered.`);
  for (const color of sequence) { await page.keyboard.press(String(colors.indexOf(color) + 1)); await page.waitForTimeout(250); }
  return sequence;
}

test('plays three real random rounds, fails, saves best and works on phone', async ({ page }) => {
  await page.goto('/');
  await observePlayback(page);
  await page.keyboard.press('1');
  await expect(page.locator('body')).toHaveAttribute('data-phase', 'idle');
  await page.getByRole('button', { name: 'Start a game' }).click();
  for (let round = 1; round <= 3; round++) {
    expect(await inputSequence(page)).toHaveLength(round);
    await expect(page.locator('#score')).toHaveText(String(round).padStart(2, '0'));
  }
  await expect(page.locator('body')).toHaveAttribute('data-phase', 'input', { timeout: 15000 });
  const expected = await page.evaluate(() => window.observedSequence[0]);
  await page.keyboard.press(String(colors.findIndex(color => color !== expected) + 1));
  await expect(page.locator('body')).toHaveAttribute('data-phase', 'game-over');
  await expect(page.locator('#score')).toHaveText('03');
  await page.reload();
  await expect(page.locator('#best')).toHaveText('03');
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.getByRole('button', { name: 'Start a game' }).click();
  await expect(page.locator('body')).toHaveAttribute('data-phase', 'input');
  await page.getByRole('button', { name: 'Sound on' }).click();
  await expect(page.getByRole('button', { name: 'Sound off' })).toHaveAttribute('aria-pressed', 'false');
});

test('restart cancels playback and inter-round timers', async ({ page }) => {
  await page.goto('/');
  await observePlayback(page);
  await page.getByRole('button', { name: 'Start a game' }).click();
  await page.waitForTimeout(200);
  await page.getByRole('button', { name: 'Restart game' }).click();
  await page.waitForTimeout(900);
  await expect(page.locator('body')).toHaveAttribute('data-phase', 'watching');
  expect(await inputSequence(page)).toHaveLength(1);
  await expect(page.locator('body')).toHaveAttribute('data-phase', 'round-complete');
  await page.getByRole('button', { name: 'Restart game' }).click();
  await page.waitForTimeout(1400);
  await expect(page.locator('body')).toHaveAttribute('data-phase', 'input');
  expect(await page.evaluate(() => window.observedSequence.length)).toBe(1);
  await expect(page.locator('#score')).toHaveText('00');
});
