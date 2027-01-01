/** Mengukur fps cerita dan globe di Chrome tanpa jendela. Syaratnya sama dengan `measure.mjs`. */
import { chromium } from '@playwright/test';

const browser = await chromium.launch({
	channel: 'chrome',
	// Alamat pratinjau bukan asal yang diizinkan API, jadi pemeriksaan CORS dimatikan di sini saja.
	args: ['--enable-gpu', '--use-angle=d3d11', '--disable-web-security']
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto('http://localhost:4173/');
await page.waitForSelector('.note', { state: 'attached' });
await page.waitForTimeout(3000);

const result = await page.evaluate(async () => {
	const gl = document.createElement('canvas').getContext('webgl');
	const gpu = gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL);
	const canvas = document.querySelector('.stage canvas');
	async function record(seconds, step) {
		const gaps = [];
		const start = performance.now();
		let last = start;
		while (last - start < seconds * 1000) {
			await new Promise(requestAnimationFrame);
			const now = performance.now();
			step((now - start) / (seconds * 1000));
			gaps.push(now - last);
			last = now;
		}
		gaps.sort((a, b) => a - b);
		const p95 = gaps[Math.floor(gaps.length * 0.95)];
		return `${(gaps.length / seconds).toFixed(0)} fps, jeda p95 ${p95.toFixed(1)} ms`;
	}
	const end = document.querySelector('#peta').offsetTop;
	const story = await record(10, (t) => scrollTo(0, end * t));
	scrollTo(0, end);
	const send = (type, x) =>
		canvas.dispatchEvent(
			new PointerEvent(type, { pointerId: 1, clientX: x, clientY: 400, bubbles: true, buttons: 1 })
		);
	canvas.setPointerCapture = () => {};
	send('pointerdown', 900);
	const globe = await record(6, (t) => send('pointermove', 900 + Math.sin(t * 20) * 200));
	send('pointerup', 900);
	return { gpu, cerita: story, globe, gempa: document.querySelectorAll('.list li').length };
});
console.log(result);
await browser.close();
