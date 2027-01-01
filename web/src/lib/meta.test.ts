import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import Meta from './components/Meta.svelte';
import { texts } from './i18n';

const head = (site: string, locale: 'id' | 'en' = 'id') =>
	render(Meta, { props: { locale, page: 'map', site } }).head;

describe('pratinjau tautan', () => {
	it('memakai alamat penuh setelah domain ditetapkan', () => {
		const html = head('https://contoh.test/');
		expect(html).toContain('property="og:image" content="https://contoh.test/og-id.jpg"');
		expect(html).toContain('property="og:url" content="https://contoh.test/peta"');
		expect(html).toContain('hreflang="en" href="https://contoh.test/en/map"');
		expect(head('https://contoh.test', 'en')).toContain('https://contoh.test/og-en.jpg');
	});

	it('tanpa domain tidak menulis alamat gambar yang salah', () => {
		expect(head('')).not.toContain('og:image');
		expect(head('')).not.toContain('canonical');
		expect(head('')).toContain(`property="og:title" content="${texts.id.map.title}"`);
	});
});
