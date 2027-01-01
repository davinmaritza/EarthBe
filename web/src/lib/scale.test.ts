import { expect, it } from 'vitest';
import { legend, probabilityClass } from './scale';

it.each([
	[7, 0.0009, 0],
	[7, 0.001, 1],
	[7, 0.005, 2],
	[7, 0.01, 3],
	[7, 0.05, 4],
	[30, 0.0049, 0],
	[30, 0.005, 1],
	[30, 0.149, 3],
	[30, 0.15, 4]
] as const)('%i hari: peluang %f masuk kelas %i', (horizon, value, expected) => {
	expect(probabilityClass(value, horizon)).toBe(expected);
});

it('W-6: legenda mengikuti rentang waktu dan selalu berisi angka', () => {
	expect(legend(7, 'id')).toEqual(['< 0,1%', '0,1–0,5%', '0,5–1%', '1–5%', '≥ 5%']);
	expect(legend(30, 'id')).toEqual(['< 0,5%', '0,5–2%', '2–5%', '5–15%', '≥ 15%']);
});
