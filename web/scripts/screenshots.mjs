/** Mengambil gambar untuk README ke `docs/images/`. Syaratnya sama dengan `measure.mjs`. */
import { chromium } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const out = (name) => fileURLToPath(new URL(`../../docs/images/${name}.jpg`, import.meta.url));
const browser = await chromium.launch({
	channel: 'chrome',
	// Alamat pratinjau bukan asal yang diizinkan API.
	args: ['--enable-gpu', '--use-angle=d3d11', '--disable-web-security']
});
const page = await browser.newPage({ viewport: { width: 1440, height: 810 } });
const shot = (name) => page.screenshot({ path: out(name), type: 'jpeg', quality: 88 });

await page.goto('http://localhost:4173/en');
await page.waitForSelector('.note', { state: 'attached' });
await page.waitForTimeout(2500);
await shot('story');
await page.evaluate(() =>
	scrollTo(0, document.querySelectorAll('.story > section')[2].offsetTop)
);
await page.waitForTimeout(2500);
await shot('fault');

await page.goto('http://localhost:4173/en/map');
await page.locator('.list li').first().waitFor();
await page.waitForTimeout(3000);
await page.locator('.tabs label').last().click();
await page.locator('tbody tr button').first().click();
await page.waitForTimeout(3500);
await shot('map');

await page.goto('http://localhost:4173/en/method');
await page.locator('.wide').scrollIntoViewIfNeeded();
await page.evaluate(() => scrollTo(0, document.querySelector('.wide').offsetTop - 40));
await page.waitForTimeout(800);
await shot('method');
await browser.close();
