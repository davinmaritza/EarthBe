import { describe, expect, it } from 'vitest';
import { blockShift, storyTime, sweep } from './motion';
import { latLonOf, pointOn, spin } from './sphere';

describe('waktu cerita', () => {
	const tops = [0, 1000, 2500, 3000];

	it('bilangan bulat saat satu bagian tepat di atas layar', () => {
		expect(tops.map((top) => storyTime(top, tops))).toEqual([0, 1, 2, 3]);
		expect(storyTime(1750, tops)).toBe(1.5);
	});

	it('berhenti di kedua ujung', () => {
		expect(storyTime(-80, tops)).toBe(0);
		expect(storyTime(9000, tops)).toBe(3);
	});
});

it('sweep bergerak halus dari 0 ke 1', () => {
	expect([sweep(1, 2, 0), sweep(1, 2, 1.5), sweep(1, 2, 5)]).toEqual([0, 0.5, 1]);
});

describe('patahan', () => {
	const near = 0;
	const far = 1;

	it('tepi patahan tertahan sementara batu yang jauh terus terdorong', () => {
		expect(blockShift(near, 1, 0)).toBe(0);
		expect(blockShift(far, 1, 0)).toBeGreaterThan(0);
		expect(blockShift(far, 0.5, 0)).toBeLessThan(blockShift(far, 1, 0));
	});

	it('setelah lepas, tepi menyusul dan batu kembali lurus', () => {
		expect(blockShift(near, 1, 1)).toBeCloseTo(blockShift(far, 1, 1));
		expect(blockShift(far, 1, 1)).toBe(blockShift(far, 1, 0));
	});
});

describe('bola', () => {
	it.each([[-6.2, 106.8], [0, 0], [45, -170], [-60, 142]])('%f, %f kembali ke asal', (lat, lon) => {
		const back = latLonOf(pointOn(lat, lon, 2.5));
		expect(back.lat).toBeCloseTo(lat);
		expect(back.lon).toBeCloseTo(lon);
	});

	it('titik yang dituju menghadap kamera setelah globe diputar', () => {
		const [x, y, z] = spin(pointOn(-2.5, 118, 1), -2.5, 118);
		expect([x, y]).toEqual([expect.closeTo(0), expect.closeTo(0)]);
		expect(z).toBeCloseTo(1);
	});

	it('utara di atas dan timur di kanan', () => {
		expect(spin(pointOn(5, 118, 1), 0, 118)[1]).toBeGreaterThan(0);
		expect(spin(pointOn(0, 125, 1), 0, 118)[0]).toBeGreaterThan(0);
	});
});
