/**
 * Mengukur batas di bagian 4 `docs/TDD_PLAN.md` terhadap hasil `pnpm build`.
 * Jalankan `pnpm preview --port 4173` dan API lebih dulu, lalu `node scripts/measure.mjs`.
 */
import { chromium } from '@playwright/test';

const SITE = 'http://localhost:4173';
const API = 'http://127.0.0.1:8080/api/v1';
const median = (values) => values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)];

/** LCP dengan jaringan dan CPU yang diperlambat setara Lighthouse ponsel. */
async function lcp(browser, path) {
	const results = [];
	for (let i = 0; i < 5; i++) {
		const context = await browser.newContext({
			viewport: { width: 412, height: 823 },
			deviceScaleFactor: 1.75,
			isMobile: true,
			hasTouch: true
		});
		const page = await context.newPage();
		const cdp = await context.newCDPSession(page);
		await cdp.send('Network.enable');
		await cdp.send('Network.emulateNetworkConditions', {
			offline: false,
			latency: 150,
			downloadThroughput: (1.6 * 1024 * 1024) / 8,
			uploadThroughput: (750 * 1024) / 8
		});
		await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
		await page.goto(SITE + path, { waitUntil: 'commit' });
		await page.waitForTimeout(5000);
		results.push(
			await page.evaluate(
				() =>
					new Promise((resolve) =>
						new PerformanceObserver((list) => resolve(list.getEntries().at(-1).startTime)).observe({
							type: 'largest-contentful-paint',
							buffered: true
						})
					)
			)
		);
		await context.close();
	}
	return `LCP ${path}: median ${Math.round(median(results))} ms (${results.map(Math.round).join(', ')})`;
}

/** Tetap di bawah batas 120 permintaan per menit. */
async function api() {
	const times = [];
	const paths = ['/forecast?horizon=7', '/forecast?horizon=30', '/events?limit=50', '/model'];
	for (let i = 0; i < 100; i++) {
		const start = performance.now();
		const response = await fetch(API + paths[i % paths.length]);
		await response.arrayBuffer();
		if (!response.ok) throw new Error(`API menjawab ${response.status}`);
		times.push(performance.now() - start);
	}
	const p95 = times.toSorted((a, b) => a - b)[94];
	return `API: p95 ${p95.toFixed(1)} ms, median ${median(times).toFixed(1)} ms dari 100 permintaan`;
}

console.log(await api());
const browser = await chromium.launch({ channel: 'chrome' });
console.log(await lcp(browser, '/'));
console.log(await lcp(browser, '/metode'));
await browser.close();
