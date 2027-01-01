import { describe, expect, it } from 'vitest';
import { cellRows, sortRows, type SortKey } from './table';

const rows = cellRows(
	[
		{ id: 'r05c12', lat: -6.5, lon: 106.5, probability: 0.02, baseline: 0.01 },
		{ id: 'r00c00', lat: -11.5, lon: 94.5, probability: 0.001, baseline: 0.002 },
		{ id: 'r03c16', lat: -8.5, lon: 110.5, probability: 0.04, baseline: 0.04 }
	],
	'id'
);

describe('tabel sel', () => {
	it('memuat tempat, batas, peluang, dan pembanding', () => {
		expect(rows[0]).toMatchObject({
			id: 'r05c12',
			place: 'Sekitar Jakarta',
			bounds: '6–7° LS, 106–107° BT',
			probability: 0.02,
			times: 2
		});
	});

	it('diurutkan menurut kolom tanpa mengubah data asal', () => {
		const ids = (key: SortKey, down: boolean) => sortRows(rows, key, down).map((row) => row.id);
		expect(ids('probability', true)).toEqual(['r03c16', 'r05c12', 'r00c00']);
		expect(ids('probability', false)).toEqual(['r00c00', 'r05c12', 'r03c16']);
		expect(ids('times', true)).toEqual(['r05c12', 'r03c16', 'r00c00']);
		const places = sortRows(rows, 'place', false).map((row) => row.place);
		expect(places).toEqual([...places].sort((a, b) => a.localeCompare(b, 'id', { numeric: true })));
		expect(rows[0].id).toBe('r05c12');
	});
});
