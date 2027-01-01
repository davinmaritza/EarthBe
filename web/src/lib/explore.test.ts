import { render } from 'svelte/server';
import { beforeEach, describe, expect, it } from 'vitest';
import { ApiError, type Api, type CellDetail, type Forecast, type Horizon } from './api';
import CellPanel from './components/CellPanel.svelte';
import Explore from './components/Explore.svelte';
import { ExploreState } from './explore.svelte';
import { allCells } from './grid';

const NOW = Date.parse('2027-01-01T15:24:00Z');
const ISSUED = '2027-01-01T15:00:00Z';

const run = (horizon: Horizon) =>
	({
		issued_at: ISSUED,
		valid_until: '2027-01-08T15:00:00Z',
		horizon_days: horizon,
		source: 'model',
		model_version: 'uji',
		stale: false
	}) as const;

const forecast = (horizon: Horizon): Forecast => ({
	...run(horizon),
	min_magnitude: 5,
	cells: allCells().map((c) => ({
		id: c.id,
		lat: c.south + 0.5,
		lon: c.west + 0.5,
		probability: horizon === 7 ? 0.0004 : 0.14,
		baseline: horizon === 7 ? 0.0004 : 0.1
	}))
});

const detail = (id: string): CellDetail => ({
	id,
	m45_last_30_days: 3,
	m45_last_365_days: 41,
	forecasts: []
});

const quake = {
	id: 'usgs:a',
	source: 'usgs' as const,
	time: '2026-12-31T11:37:04Z',
	lat: -2.17,
	lon: 138.08,
	depth_km: 25.6,
	magnitude: 5.1,
	place: '248 km ESE of Biak, Indonesia',
	status: 'reviewed'
};

const fail = async () => {
	throw new ApiError('mati');
};

let api: Api;
let state: ExploreState;
beforeEach(() => {
	api = {
		forecast: async (horizon) => forecast(horizon),
		cell: async (id) => detail(id),
		events: async () => ({ stale: false, events: [quake] }),
		model: fail
	};
	state = new ExploreState(api, () => NOW);
});

const page = () => render(Explore, { props: { explore: state } }).body;
const panel = () => render(CellPanel, { props: { explore: state } }).body;

describe('keadaan data', () => {
	it('memuat, lalu menampilkan gempa dan umur peluang', async () => {
		expect(page()).toContain('Memuat');
		await state.load();
		expect(page()).toContain('248 km timur-tenggara Biak');
		expect(page()).toContain('Dihitung 24 menit lalu');
		expect(page()).not.toContain('Coba lagi');
	});

	it('W-4: API mati menampilkan pesan, tombol coba lagi, dan tautan BMKG', async () => {
		api.forecast = fail;
		api.events = fail;
		await state.load();
		expect(page()).toContain('tidak bisa dimuat');
		expect(page()).toContain('Daftar gempa belum tersedia.');
		expect(page()).toContain('Coba lagi');
		expect(page()).toContain('https://www.bmkg.go.id');

		api.forecast = async (horizon) => forecast(horizon);
		api.events = async () => ({ stale: false, events: [] });
		await state.load();
		expect(page()).not.toContain('Coba lagi');
		expect(page()).toContain('Belum ada gempa');
	});

	it('data lama tetap tampil saat pembaruan gagal', async () => {
		await state.load();
		api.events = fail;
		await state.load();
		expect(page()).toContain('248 km timur-tenggara Biak');
		expect(page()).toContain('Coba lagi');
	});

	it('W-5: peluang basi menampilkan pita, dari API atau dari umurnya', async () => {
		await state.load();
		expect(page()).not.toContain('belum diperbarui');
		api.forecast = async (horizon) => ({ ...forecast(horizon), stale: true });
		await state.load();
		expect(page()).toContain('belum diperbarui');

		const later = new ExploreState(
			{ ...api, forecast: async (horizon) => forecast(horizon) },
			() => NOW + 4 * 3_600_000
		);
		await later.load();
		expect(render(Explore, { props: { explore: later } }).body).toContain('belum diperbarui');
	});
});

describe('panel sel', () => {
	it('W-6: angka dan legenda mengikuti rentang waktu', async () => {
		await state.load();
		await state.select('r05c12');
		state.horizon = 30;
		expect(panel()).toContain('14%');
		expect(panel()).toContain('1,4 kali rata-rata jangka panjang');
		expect(page()).toContain('5–15%');
		state.horizon = 7;
		expect(panel()).toContain('&lt; 0,1%');
		expect(page()).toContain('1–5%');
	});

	it('memuat tempat, batas, jumlah gempa, dan kalimat tetap', async () => {
		await state.load();
		await state.select('r05c12');
		for (const text of ['Sekitar Jakarta', '6–7° LS', '41', 'Ini peluang, bukan peringatan.']) {
			expect(panel()).toContain(text);
		}
	});

	it('W-12: klimatologi tidak pernah berlabel AI', async () => {
		api.forecast = async (horizon) => ({ ...forecast(horizon), source: 'climatology' });
		await state.load();
		await state.select('r05c12');
		expect(panel()).toContain('Statistik jangka panjang');
		expect(panel() + page()).not.toMatch(/\bAI\b/);
	});

	it('jawaban yang terlambat tidak menimpa sel yang baru dipilih', async () => {
		await state.load();
		let release = () => {};
		const slow = new Promise<void>((resolve) => (release = resolve));
		api.cell = async (id) => {
			if (id === 'r00c00') await slow;
			return detail(id);
		};
		const first = state.select('r00c00');
		await state.select('r05c12');
		release();
		await first;
		expect(state.detail?.id).toBe('r05c12');
	});

	it('jumlah gempa yang gagal dimuat tidak menyembunyikan peluang', async () => {
		api.cell = fail;
		await state.load();
		await state.select('r05c12');
		expect(panel()).toContain('14%');
		expect(panel()).toContain('tidak bisa dimuat');
	});
});

describe('tanpa 3D', () => {
	it('W-7: tanpa WebGL, peta 2D dan tabel tampil', async () => {
		await state.load();
		expect(page()).not.toContain('data-cell=');
		state.globeFailed = true;
		expect(page().match(/data-cell="/g)).toHaveLength(912);
		expect(page().match(/<th scope="row"/g)).toHaveLength(912);
	});

	it('pengunjung bisa memilih peta 2D dan kembali ke globe', async () => {
		await state.load();
		state.flatChosen = true;
		expect(page()).toContain('data-cell=');
		state.flatChosen = false;
		expect(page()).not.toContain('data-cell=');
	});

	it('W-6: tabel dan peta 2D mengikuti rentang waktu', async () => {
		await state.load();
		state.globeFailed = true;
		state.horizon = 30;
		expect(page()).toContain('14%');
		expect(page()).toContain('fill="#e8944a"');
		state.horizon = 7;
		expect(page()).not.toContain('14%');
		expect(page()).not.toContain('fill="#e8944a"');
	});

	it('peta 2D menggambar gempa terbaru', async () => {
		await state.load();
		state.flatChosen = true;
		expect(page()).toContain('cx="138.08"');
		expect(page()).toContain('cy="2.17"');
	});
});

describe('bahasa Inggris', () => {
	it('W-2: angka dan teks layar peta', async () => {
		const english = new ExploreState(api, () => NOW, 'en');
		await english.load();
		await english.select('r05c12');
		english.globeFailed = true;
		english.horizon = 7;
		const body =
			render(Explore, { props: { explore: english } }).body +
			render(CellPanel, { props: { explore: english } }).body;
		for (const text of ['&lt; 0.1%', 'Near Jakarta', '6–7° S', 'Calculated 24 minutes ago']) {
			expect(body).toContain(text);
		}
		expect(body).not.toMatch(/\b(gempa|peluang|sel|hari|dalam|Sekitar)\b/);
	});
});
