import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import metadata from '../../../models/metadata.json';
import Method from './pages/Method.svelte';
import { modelSummary } from './server/model';

const body = (locale: 'id' | 'en') =>
	render(Method, { props: { locale, model: modelSummary() } }).body;

describe('halaman metode', () => {
	it('skor berasal dari metadata model', () => {
		const model = modelSummary();
		expect(model.version).toBe(metadata.version);
		expect(model.horizons[7].skill).toBe(metadata.horizons['7'].test.brier_skill);
		expect(body('id')).toContain('1,3%');
		expect(body('en')).toContain('1.3%');
	});

	it('menyebut peluang tinggi yang terlalu tinggi dengan angka uji', () => {
		const last = metadata.horizons['30'].test.reliability.at(-1)!;
		for (const value of [last.forecast, last.observed]) {
			expect(body('id')).toContain(`${Math.round(value * 100)}%`);
		}
	});

	it('W-12: kedua label sumber dijelaskan, dengan tautan BMKG', () => {
		for (const text of ['Statistik jangka panjang', 'Model AI', 'https://www.bmkg.go.id']) {
			expect(body('id')).toContain(text);
		}
	});
});
