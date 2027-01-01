import { describe, expect, it } from 'vitest';
import { localeOf, paths, texts } from './index';

/** Semua teks beserta jalurnya. Fungsi dibaca sebagai sumbernya. */
function flatten(value: unknown, path = ''): [string, string][] {
	if (typeof value === 'string') return [[path, value]];
	if (typeof value === 'function') return [[`${path}()`, String(value)]];
	return Object.entries(value as object).flatMap(([key, child]) => flatten(child, `${path}.${key}`));
}

describe('teks situs', () => {
	it('W-3: kunci Indonesia dan Inggris lengkap dan sama', () => {
		const [id, en] = [flatten(texts.id), flatten(texts.en)];
		expect(en.map(([key]) => key)).toEqual(id.map(([key]) => key));
		for (const [key, text] of [...id, ...en]) expect(text.trim(), key).not.toBe('');
	});

	it('W-13: tidak memuat frasa terlarang', () => {
		const banned = {
			id: /akan terjadi gempa|bahaya tinggi|\baman\b|real-?time|\blangsung\b|\bups\b/i,
			en: /will (happen|occur|strike|hit)|high danger|\bsafe\b|real-?time|\blive\b|\boops\b/i
		};
		for (const locale of ['id', 'en'] as const) {
			for (const [key, text] of flatten(texts[locale])) expect(text, key).not.toMatch(banned[locale]);
		}
	});

	it('bahasa mengikuti alamat', () => {
		for (const path of Object.values(paths.id)) expect(localeOf(path)).toBe('id');
		for (const path of Object.values(paths.en)) expect(localeOf(path)).toBe('en');
		expect(localeOf('/energi')).toBe('id');
	});
});
