/** Isi tabel sel: semua angka di peta dalam bentuk teks. */
import type { Forecast } from './api';
import { boundsText, nearestPlace, parseCell } from './grid';
import type { Locale } from './i18n';

export type SortKey = 'place' | 'probability' | 'times';

export interface CellRow {
	id: string;
	lat: number;
	lon: number;
	place: string;
	bounds: string;
	probability: number;
	/** Peluang dibagi rata-rata jangka panjang. */
	times: number;
}

export function cellRows(cells: Forecast['cells'], locale: Locale): CellRow[] {
	return cells.map(({ id, lat, lon, probability, baseline }) => ({
		id,
		lat,
		lon,
		place: nearestPlace(lat, lon, locale),
		bounds: boundsText(parseCell(id)!, locale),
		probability,
		times: probability / baseline
	}));
}

export function sortRows(rows: CellRow[], key: SortKey, descending: boolean): CellRow[] {
	const { compare } = new Intl.Collator('id', { numeric: true });
	const order = (a: CellRow, b: CellRow) =>
		key === 'place' ? compare(a.place, b.place) : a[key] - b[key];
	return rows.toSorted((a, b) => (descending ? order(b, a) : order(a, b)));
}
