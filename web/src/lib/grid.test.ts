import { describe, expect, it } from 'vitest';
import cases from '../../../fixtures/grid_cases.json';
import { allCells, boundsText, cellAt, nearestPlace, parseCell } from './grid';

describe('grid web sama dengan backend', () => {
	const inside = (cases as { inside: { lat: number; lon: number; id: string }[] }).inside;

	it('memakai kasus bersama dari fixtures', () => {
		expect(inside.length).toBeGreaterThan(0);
		for (const { lat, lon, id } of inside) expect(cellAt(lat, lon)).toBe(id);
	});

	it('menolak titik di luar wilayah', () => {
		for (const [lat, lon] of [[7, 110], [-12.01, 110], [0, 142], [0, 93.9], [NaN, 100]]) {
			expect(cellAt(lat, lon)).toBeNull();
		}
	});

	it('memiliki 912 sel unik yang bisa dibaca balik', () => {
		const cells = allCells();
		expect(new Set(cells.map((c) => c.id)).size).toBe(912);
		for (const c of cells) expect(parseCell(c.id)).toEqual(c);
		expect(parseCell('r99c99')).toBeNull();
	});
});

describe('keterangan sel', () => {
	it('menulis batas lintang dan bujur', () => {
		expect(boundsText({ id: 'r05c12', south: -7, west: 106 }, 'id')).toBe('6–7° LS, 106–107° BT');
		expect(boundsText({ id: 'r12c12', south: 0, west: 106 }, 'id')).toBe('0–1° LU, 106–107° BT');
	});

	it('menyebut kota terdekat', () => {
		expect(nearestPlace(-6.5, 106.5, 'id')).toMatch(/^Sekitar /);
		expect(nearestPlace(-11.5, 94.5, 'id')).toMatch(/^Laut, \d[\d.]* km dari /);
	});
});
