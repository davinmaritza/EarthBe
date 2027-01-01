/** Pencarian kota dan kabupaten. Dimuat terpisah saat kolom pencarian dipakai. */
import rows from './data/cities.json';
import type { Locale } from './i18n';

export interface City {
	name: string;
	/** Salah berarti kabupaten. */
	city: boolean;
	/** Ibu kota kabupaten. Kosong bila titiknya titik wilayah. */
	seat: string;
	province: string;
	lat: number;
	lon: number;
}

export const CITIES: readonly City[] = (
	rows as [string, number, string, string, number, number][]
).map(([name, city, seat, province, lat, lon]) => ({ name, city: city === 1, seat, province, lat, lon }));

/** Sebutan sehari-hari yang berbeda dari nama resminya. */
const ALIASES: Record<string, string[]> = {
	Surakarta: ['Solo'],
	Yogyakarta: ['Jogja', 'Jogjakarta'],
	Makassar: ['Ujung Pandang']
};

export function cityLabel({ name, city }: City, locale: Locale): string {
	if (name === 'Jakarta') return name;
	if (locale === 'en') return `${name} ${city ? 'City' : 'Regency'}`;
	return `${city ? 'Kota' : 'Kabupaten'} ${name}`;
}

/** Huruf kecil tanpa spasi dan tanda baca, supaya "Palangkaraya" cocok. */
const plain = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, '');

const index = CITIES.map((city) => ({
	city,
	/** Dari yang paling cocok. */
	keys: [
		[plain(city.name), ...(city.city ? (ALIASES[city.name] ?? []).map(plain) : [])],
		[cityLabel(city, 'id'), cityLabel(city, 'en'), city.city ? '' : `Kab ${city.name}`].map(plain),
		[plain(city.seat)],
		city.name.split(/[ -]/).slice(1).map(plain),
		[plain(city.province)]
	]
}));

export function searchCities(query: string): City[] {
	const wanted = plain(query);
	if (!wanted) return [];
	return index
		.map(({ city, keys }) => ({
			city,
			exact: keys[0].includes(wanted) ? 0 : 1,
			rank: keys.findIndex((group) => group.some((key) => key.startsWith(wanted)))
		}))
		.filter(({ rank }) => rank >= 0)
		.sort(
			(a, b) => a.exact - b.exact || a.rank - b.rank || Number(b.city.city) - Number(a.city.city)
		)
		.slice(0, 40)
		.map(({ city }) => city);
}
