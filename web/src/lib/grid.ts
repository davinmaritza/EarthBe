/** Grid 1° yang sama dengan `backend/crates/core/src/grid.rs`. */
import { whole } from './format';
import { texts, type Locale } from './i18n';
import { PLACES } from './places';

export const SOUTH = -12;
export const WEST = 94;
export const ROWS = 19;
export const COLS = 48;

export interface Cell {
	id: string;
	south: number;
	west: number;
}

function cell(row: number, col: number): Cell {
	const two = (n: number) => String(n).padStart(2, '0');
	return { id: `r${two(row)}c${two(col)}`, south: SOUTH + row, west: WEST + col };
}

export function cellAt(lat: number, lon: number): string | null {
	const row = Math.floor(lat - SOUTH);
	const col = Math.floor(lon - WEST);
	if (!(row >= 0 && row < ROWS && col >= 0 && col < COLS)) return null;
	return cell(row, col).id;
}

/** Semua 912 sel, berurutan per baris dari selatan. */
export function allCells(): Cell[] {
	return Array.from({ length: ROWS * COLS }, (_, i) => cell(Math.floor(i / COLS), i % COLS));
}

export function parseCell(id: string): Cell | null {
	const match = /^r(\d\d)c(\d\d)$/.exec(id);
	if (!match || Number(match[1]) >= ROWS || Number(match[2]) >= COLS) return null;
	return cell(Number(match[1]), Number(match[2]));
}

export function boundsText({ south, west }: Cell, locale: Locale): string {
	const t = texts[locale].format;
	const lat = south < 0 ? `${-south - 1}–${-south}° ${t.south}` : `${south}–${south + 1}° ${t.north}`;
	return `${lat}, ${west}–${west + 1}° ${t.east}`;
}

/** Kota besar terdekat dari titik tengah sel, supaya angka punya tempat. */
export function nearestPlace(lat: number, lon: number, locale: Locale): string {
	const t = texts[locale].format;
	const rad = Math.PI / 180;
	let best = { name: '', km: Infinity };
	for (const [name, placeLat, placeLon] of PLACES) {
		const cos =
			Math.sin(lat * rad) * Math.sin(placeLat * rad) +
			Math.cos(lat * rad) * Math.cos(placeLat * rad) * Math.cos((lon - placeLon) * rad);
		const km = 6371 * Math.acos(Math.min(cos, 1));
		if (km < best.km) best = { name, km };
	}
	if (best.km < 100) return t.near(best.name);
	const rounded = whole(Math.round(best.km / 10) * 10, locale);
	return best.km < 300 ? t.from(rounded, best.name) : t.sea(rounded, best.name);
}
