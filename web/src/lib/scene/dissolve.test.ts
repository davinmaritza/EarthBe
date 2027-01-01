import { describe, expect, it } from 'vitest';
import { crumble, frontOrder, settle } from './dissolve';

describe('judul larut menjadi butiran', () => {
	it('utuh di awal dan habis di akhir, di mana pun letaknya', () => {
		for (const order of [0, 0.4, 1]) {
			expect(crumble(order, 0)).toBe(0);
			expect(crumble(order, 1)).toBe(1);
		}
	});

	it('bagian dekat batu lepas lebih dulu', () => {
		expect(crumble(0, 0.3)).toBeGreaterThan(crumble(0.5, 0.3));
		expect(crumble(1, 0.3)).toBe(0);
	});

	it('urutan dimulai dari kanan atas dan selesai di kiri bawah', () => {
		expect(frontOrder(400, 0, 400, 200)).toBeCloseTo(0);
		expect(frontOrder(0, 200, 400, 200)).toBeCloseTo(1);
		expect(frontOrder(200, 100, 400, 200)).toBeCloseTo(0.5);
	});
});

it('settle melambat menuju posisi akhir dan berhenti di sana', () => {
	expect([settle(-1), settle(0), settle(1), settle(4)]).toEqual([0, 0, 1, 1]);
	expect(settle(0.5)).toBeGreaterThan(0.8);
});
