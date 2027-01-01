/**
 * Membuat gambar pratinjau tautan dan gambar batu untuk pengunjung tanpa JavaScript.
 * Jalankan setelah `pnpm build`, dengan `pnpm preview` menyala, lalu build sekali lagi.
 */
import { chromium } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const out = (name) => fileURLToPath(new URL(`../static/${name}.jpg`, import.meta.url));
const browser = await chromium.launch({
	channel: 'chrome',
	args: ['--enable-gpu', '--use-angle=d3d11']
});
for (const [locale, path] of [
	['id', '/'],
	['en', '/en']
]) {
	const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
	await page.goto(`http://localhost:4173${path}`);
	await page.addStyleTag({ content: 'header nav { visibility: hidden }' });
	await page.waitForSelector('.note', { state: 'attached' });
	await page.waitForTimeout(3500);
	await page.screenshot({ path: out(`og-${locale}`), type: 'jpeg', quality: 86 });
	if (locale === 'id') {
		await page.setViewportSize({ width: 1440, height: 810 });
		await page.addStyleTag({ content: '.opening, header { visibility: hidden !important }' });
		await page.waitForTimeout(800);
		const clip = { x: 630, y: 110, width: 680, height: 640 };
		await page.screenshot({ path: out('rock'), type: 'jpeg', quality: 86, clip });
	}
	await page.close();
}
await browser.close();
