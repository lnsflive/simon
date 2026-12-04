import { chromium } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
const svg = readFileSync(new URL('../favicon.svg', import.meta.url));
const browser = await chromium.launch({ headless: true });
try {
  const context = await browser.newContext();
  const page = await context.newPage();
  const icons = [];
  for (const size of [16, 32, 180]) {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(`<style>html,body{margin:0;background:transparent}img{display:block;width:100vw;height:100vh}</style><img src="data:image/svg+xml;base64,${svg.toString('base64')}">`);
    await page.locator('img').evaluate(img => img.decode());
    const png = await page.screenshot({ omitBackground: true });
    if (size === 32) writeFileSync(new URL('../favicon.png', import.meta.url), png);
    if (size === 180) writeFileSync(new URL('../apple-touch-icon.png', import.meta.url), png);
    else icons.push({ size, png });
  }
  const header = Buffer.alloc(6 + icons.length * 16);
  header.writeUInt16LE(1, 2); header.writeUInt16LE(icons.length, 4);
  let offset = header.length;
  for (const [index, { size, png }] of icons.entries()) {
    const entry = 6 + index * 16;
    header[entry] = size; header[entry + 1] = size;
    header.writeUInt16LE(1, entry + 4); header.writeUInt16LE(32, entry + 6);
    header.writeUInt32LE(png.length, entry + 8); header.writeUInt32LE(offset, entry + 12);
    offset += png.length;
  }
  writeFileSync(new URL('../favicon.ico', import.meta.url), Buffer.concat([header, ...icons.map(icon => icon.png)]));
} finally { await browser.close(); }
