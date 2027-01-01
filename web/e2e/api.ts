import type { Page } from '@playwright/test';

const run = (horizon: number) => ({
	issued_at: new Date(Date.now() - 24 * 60_000).toISOString(),
	valid_until: new Date(Date.now() + horizon * 86_400_000).toISOString(),
	horizon_days: horizon,
	source: 'model',
	model_version: 'uji',
	stale: false
});

const two = (n: number) => String(n).padStart(2, '0');

/** Peluang tertinggi ada di sel Jakarta, r05c12. */
function forecast(horizon: number) {
	const cells = Array.from({ length: 912 }, (_, i) => {
		const [row, col] = [Math.floor(i / 48), i % 48];
		const id = `r${two(row)}c${two(col)}`;
		const probability = (id === 'r05c12' ? 0.3 : (i % 90) / 1000 + 0.0002) * (horizon / 30);
		return { id, lat: row - 11.5, lon: col + 94.5, probability, baseline: 0.02 * (horizon / 30) };
	});
	return { ...run(horizon), min_magnitude: 5, cells };
}

const quakes = Array.from({ length: 12 }, (_, i) => ({
	id: `usgs:${i}`,
	source: 'usgs',
	time: new Date(Date.now() - i * 3_600_000).toISOString(),
	lat: -2 - i / 2,
	lon: 138 - i * 3,
	depth_km: 20 * i,
	magnitude: 4.5 + i / 10,
	place: `${40 + i} km ESE of Biak, Indonesia`,
	status: 'reviewed'
}));

/** Menjawab semua permintaan API tanpa server. */
export async function mockApi(page: Page): Promise<void> {
	await page.route('**/api/v1/**', (route) => {
		const url = new URL(route.request().url());
		const path = url.pathname.replace('/api/v1', '');
		const headers = { 'access-control-allow-origin': '*' };
		if (path === '/forecast') {
			return route.fulfill({ headers, json: forecast(Number(url.searchParams.get('horizon'))) });
		}
		if (path === '/events') {
			return route.fulfill({ headers, json: { stale: false, events: quakes } });
		}
		if (path.startsWith('/forecast/cells/')) {
			const json = { id: path.slice(16), m45_last_30_days: 3, m45_last_365_days: 41, forecasts: [] };
			return route.fulfill({ headers, json });
		}
		return route.fulfill({ headers, status: 503, json: {} });
	});
}
