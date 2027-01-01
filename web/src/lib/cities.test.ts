import { describe, expect, it } from 'vitest';
import { CITIES, cityLabel, searchCities } from './cities';
import { cellAt } from './grid';
import { PLACES } from './places';

const labels = (query: string) => searchCities(query).map((city) => cityLabel(city, 'id'));

describe('daftar kota', () => {
	it('memuat semua wilayah, dan semuanya ada di dalam peta', () => {
		expect(CITIES).toHaveLength(509);
		expect(new Set(CITIES.map((city) => cityLabel(city, 'id'))).size).toBe(509);
		expect(CITIES.filter((city) => !cellAt(city.lat, city.lon))).toEqual([]);
	});

	it('letaknya cocok dengan kota acuan yang ditulis terpisah', () => {
		const compared = PLACES.flatMap(([name, lat, lon]) => {
			const city = CITIES.find((c) => c.city && c.name.replace(/ /g, '') === name.replace(/ /g, ''));
			return city ? [{ name, off: Math.hypot(city.lat - lat, city.lon - lon) }] : [];
		});
		expect(compared.length).toBeGreaterThan(30);
		expect(compared.filter(({ off }) => off > 0.25)).toEqual([]);
	});

	it.each([
		['Kabupaten Kutai Kartanegara', 'r11c22'],
		['Kabupaten Cianjur', 'r05c13'],
		['Kabupaten Padang Lawas Utara', 'r13c05'],
		['Kota Palu', 'r11c25']
	])('%s ada di sel %s', (label, cell) => {
		const city = CITIES.find((c) => cityLabel(c, 'id') === label)!;
		expect(cellAt(city.lat, city.lon)).toBe(cell);
	});
});

describe('pencarian', () => {
	it('kota tampil sebelum kabupaten dengan nama yang sama', () => {
		expect(labels('bandung').slice(0, 2)).toEqual(['Kota Bandung', 'Kabupaten Bandung']);
		expect(labels('kab bandung')[0]).toBe('Kabupaten Bandung');
	});

	it.each([
		['jakarta', 'Jakarta'],
		['SOLO', 'Kota Surakarta'],
		['jogja', 'Kota Yogyakarta'],
		['palangkaraya', 'Kota Palangka Raya'],
		['soreang', 'Kabupaten Bandung'],
		['kotamobagu', 'Kota Kotamobagu']
	])('%s menemukan %s', (query, expected) => expect(labels(query)[0]).toBe(expected));

	it('nama provinsi menampilkan semua wilayahnya', () => {
		const found = searchCities('sulawesi barat');
		expect(found).toHaveLength(6);
		expect(found.every((city) => city.province === 'Sulawesi Barat')).toBe(true);
	});

	it.each(['', '  ', '.', 'zzzz'])('"%s" tidak menemukan apa pun', (query) =>
		expect(searchCities(query)).toEqual([])
	);

	it('label Inggris', () => {
		expect(cityLabel(searchCities('soreang')[0], 'en')).toBe('Bandung Regency');
		expect(cityLabel(searchCities('palu')[0], 'en')).toBe('Palu City');
	});
});
