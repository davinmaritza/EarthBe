import { describe, expect, it } from 'vitest';
import { age, depthClass, percent, placeName, ratio, wib } from './format';

describe('peluang', () => {
	it.each([
		[0.0004, 'id', '< 0,1%'],
		[0.00099, 'id', '< 0,1%'],
		[0.0042, 'id', '0,4%'],
		[0.032, 'id', '3,2%'],
		[0.032, 'en', '3.2%'],
		[0.665, 'id', '67%'],
		[0.0999, 'id', '10%']
	] as const)('W-1, W-2: %f dalam %s tampil %s', (value, locale, expected) => {
		expect(percent(value, locale)).toBe(expected);
	});

	it('dibandingkan dengan rata-rata jangka panjang', () => {
		expect(ratio(0.14, 0.1, 'en')).toBe('1.4 times the long-term average in this cell');
		expect(ratio(0.14, 0.1, 'id')).toBe('1,4 kali rata-rata jangka panjang di sel ini');
		expect(ratio(0.101, 0.1, 'id')).toBe('Hampir sama dengan rata-rata jangka panjang di sel ini');
		expect(ratio(0.05, 0.1, 'id')).toBe('0,5 kali rata-rata jangka panjang di sel ini');
	});
});

describe('waktu dan tempat', () => {
	it('waktu gempa tampil dalam WIB', () => {
		expect(wib('2026-12-31T11:37:04.62Z', 'en')).toBe('31 Dec 18:37 WIB');
		expect(wib('2026-12-31T11:37:04.62Z', 'id')).toBe('31 Des 18.37 WIB');
	});

	it.each([
		[20_000, 'baru saja'],
		[24 * 60_000, '24 menit lalu'],
		[3.2 * 3_600_000, '3 jam lalu'],
		[50 * 3_600_000, '2 hari lalu']
	])('umur %d ms', (ms, expected) => expect(age(ms, 'id')).toBe(expected));

	it.each([
		[20_000, 'just now'],
		[60_000, '1 minute ago'],
		[3.2 * 3_600_000, '3 hours ago'],
		[50 * 3_600_000, '2 days ago']
	])('umur %d ms dalam bahasa Inggris', (ms, expected) => expect(age(ms, 'en')).toBe(expected));

	it('lokasi USGS tidak diubah dalam bahasa Inggris', () => {
		expect(placeName('248 km ESE of Biak, Indonesia', 'en')).toBe('248 km ESE of Biak, Indonesia');
		expect(placeName('', 'en')).toBe('Location not given');
	});

	it.each([
		['248 km ESE of Biak, Indonesia', '248 km timur-tenggara Biak'],
		['12 km N of Dili, Timor Leste', '12 km utara Dili, Timor Leste'],
		['115 km E of Sarangani, Philippines', '115 km timur Sarangani, Filipina'],
		['80 km W of Vanimo, Papua New Guinea', '80 km barat Vanimo, Papua Nugini'],
		['Banda Sea', 'Laut Banda'],
		['off the coast of Aceh', 'off the coast of Aceh'],
		['', 'Lokasi tidak disebutkan']
	])('%s', (place, expected) => expect(placeName(place, 'id')).toBe(expected));

	it.each([
		[69.9, 'dangkal'],
		[70, 'menengah'],
		[300, 'menengah'],
		[301, 'dalam'],
		[null, 'kedalaman tidak diketahui']
	])('kedalaman %s', (km, expected) => expect(depthClass(km, 'id')).toBe(expected));
});
