/** Skala warna peluang dari `docs/DESIGN_SYSTEM.md`. Batasnya tetap tiap hari. */
import type { Horizon } from './api';
import type { Locale } from './i18n';

export const SCALE_COLORS = ['#4a3a2c', '#7e4a25', '#b8642a', '#e8944a', '#ffd9a0'] as const;

/** Batas bawah kelas 1 sampai 4, dalam persen. */
const LIMITS: Record<Horizon, readonly number[]> = {
	7: [0.1, 0.5, 1, 5],
	30: [0.5, 2, 5, 15]
};

export function probabilityClass(probability: number, horizon: Horizon): number {
	return LIMITS[horizon].filter((limit) => probability >= limit / 100).length;
}

export function legend(horizon: Horizon, locale: Locale): string[] {
	const limits = LIMITS[horizon].map((limit) => new Intl.NumberFormat(locale).format(limit));
	return [
		`< ${limits[0]}%`,
		...limits.slice(1).map((limit, i) => `${limits[i]}–${limit}%`),
		`≥ ${limits[limits.length - 1]}%`
	];
}
