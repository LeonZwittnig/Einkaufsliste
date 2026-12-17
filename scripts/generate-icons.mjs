// Erzeugt die PWA-Icons (blauer Einkaufswagen auf Weiß) per Playwright.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Playwright ist global/separat installiert (kein Projekt-Dependency); ggf. NODE_PATH setzen.
const { chromium } = createRequire(import.meta.url)('playwright');
const outDir = resolve(dirname(fileURLToPath(import.meta.url)), '../public/icons');
mkdirSync(outDir, { recursive: true });

const cart = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="100%" height="100%">
  <rect width="512" height="512" fill="#ffffff"/>
  <g fill="none" stroke="#2563eb" stroke-width="30" stroke-linecap="round" stroke-linejoin="round">
    <path d="M96 128h56l52 188h176l40-134H178"/>
  </g>
  <circle cx="226" cy="386" r="26" fill="#2563eb"/>
  <circle cx="370" cy="386" r="26" fill="#2563eb"/>
</svg>`;

const targets = [
  ['icon-192.png', 192],
  ['icon-512.png', 512],
  ['apple-touch-icon.png', 180],
];

const browser = await chromium.launch();
for (const [name, size] of targets) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<style>html,body{margin:0}</style>${cart}`);
  await page.screenshot({ path: resolve(outDir, name) });
  await page.close();
  console.log('geschrieben', name);
}
await browser.close();
