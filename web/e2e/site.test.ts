import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { mockApi } from './api';

test.beforeEach(({ page }) => mockApi(page));

const tableRows = (page: Page) => page.locator('tbody tr');

test.describe('W-10: axe tanpa pelanggaran', () => {
	// Tabel 912 baris membuat axe butuh 20 sampai 30 detik per halaman.
	test.describe.configure({ timeout: 60_000 });
	for (const path of ['/', '/peta', '/metode', '/en', '/en/map', '/en/method']) {
		for (const width of [1280, 375]) {
			test(`${path} pada ${width} px`, async ({ page }) => {
				await page.setViewportSize({ width, height: 800 });
				await page.goto(path);
				await expect(page.locator('html')).toHaveAttribute('lang', path.startsWith('/en') ? 'en' : 'id');
				if (!/met/.test(path)) {
					await page.locator('.tabs label').last().click();
					await expect(tableRows(page)).toHaveCount(912);
					await tableRows(page).first().getByRole('button').click();
					await expect(page.locator('.panel dd').first()).toHaveText('3');
				}
				const { violations } = await new AxeBuilder({ page })
					.withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
					.analyze();
				expect(
					violations.map(({ id, nodes }) => `${id}: ${nodes.slice(0, 3).map((n) => n.target)}`)
				).toEqual([]);
				const overflow = await page.evaluate(
					() => document.documentElement.scrollWidth - document.documentElement.clientWidth
				);
				expect(overflow).toBe(0);
			});
		}
	}
});

test('W-9: alur peta selesai dengan keyboard saja', async ({ page }) => {
	await page.goto('/peta');
	await expect(page.getByText('52 km', { exact: false })).toHaveCount(0);
	const focused = page.locator(':focus');
	const tabTo = async (matches: () => Promise<boolean>) => {
		for (let i = 0; i < 30; i++) {
			await page.keyboard.press('Tab');
			if (await matches()) return;
		}
		throw new Error('Tidak tercapai dengan Tab');
	};

	// Pindah ke tabel, lalu buka sel dengan peluang tertinggi.
	await tabTo(async () => (await focused.getAttribute('name')) === 'daftar');
	await page.keyboard.press('ArrowRight');
	await expect(tableRows(page)).toHaveCount(912);
	await tabTo(async () => (await focused.textContent())!.includes('Sekitar Jakarta'));
	await page.keyboard.press('Enter');
	await expect(page.locator('.panel')).toContainText('30%');
	await expect(focused).toHaveText(/Sekitar Jakarta/);

	// Esc menutup panel dan mengembalikan fokus ke baris tabel.
	await page.keyboard.press('Escape');
	await expect(page.locator('.panel')).toHaveCount(0);
	await expect(focused).toHaveClass(/cell/);

	await page.getByRole('radio', { name: '30 hari' }).focus();
	await page.keyboard.press('ArrowLeft');
	await expect(tableRows(page).first()).toContainText('7,0%');
});

test('logo: ikon tab dan aplikasi milik EarthBe, dan lambang tampil di menu', async ({ page }) => {
	await page.goto('/en');
	const brand = page.locator('header').getByRole('link', { name: 'EarthBe', exact: true });
	await expect(brand.locator('svg')).toBeVisible();
	const links = page.locator('link[rel~=icon], link[rel=apple-touch-icon], link[rel=manifest]');
	const urls = await links.evaluateAll((nodes) => nodes.map((n) => (n as HTMLLinkElement).href));
	expect(urls).toHaveLength(4);
	const manifest = await (await page.request.get('/site.webmanifest')).json();
	for (const url of [...urls, ...manifest.icons.map((icon: { src: string }) => icon.src)]) {
		const response = await page.request.get(url);
		expect(response.status(), url).toBe(200);
		expect((await response.body()).includes('svelte'), url).toBe(false);
	}
});

test('pilihan bahasa membuka halaman yang sama', async ({ page }) => {
	await page.goto('/metode');
	await page.getByRole('link', { name: 'EN' }).click();
	await expect(page).toHaveURL('/en/method');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText(/How these/);
	await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});

test('pilihan sel dan rentang bertahan saat bahasa diganti dan halaman dimuat ulang', async ({ page }) => {
	await page.goto('/peta');
	await page.locator('.tabs label').last().click();
	await tableRows(page).first().getByRole('button').click();
	await page.getByRole('radio', { name: '7 hari' }).check({ force: true });
	await expect(page).toHaveURL('/peta?cell=r05c12&days=7');
	await page.getByRole('link', { name: 'EN' }).click();
	await expect(page).toHaveURL('/en/map?cell=r05c12&days=7');
	await expect(page.locator('.panel')).toContainText('Near Jakarta');
	await expect(page.getByRole('radio', { name: '7 days' })).toBeChecked();
	await page.reload();
	await expect(page.locator('.panel')).toContainText('Near Jakarta');
	await page.keyboard.press('Escape');
	await expect(page).toHaveURL('/en/map?days=7');
});

for (const [path, heading, home] of [
	['/tidak-ada', 'Halaman ini tidak ada.', '/'],
	['/en/nothing', 'This page does not exist.', '/en']
]) {
	test(`alamat salah ${path} memberi jalan kembali`, async ({ page }) => {
		const response = await page.goto(path);
		expect(response!.status()).toBe(404);
		await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading);
		await expect(page.locator('main a').first()).toHaveAttribute('href', home);
		const { violations } = await new AxeBuilder({ page }).analyze();
		expect(violations.map(({ id }) => id)).toEqual([]);
	});
}

test('menu cerita punya latar sendiri saat batu lewat di belakangnya', async ({ page }) => {
	await page.goto('/');
	const header = page.locator('header.floating');
	const top = () => header.evaluate((node) => getComputedStyle(node).backgroundImage);
	expect(await top()).toContain('linear-gradient');
});

test.describe('tanpa JavaScript', () => {
	test.use({ javaScriptEnabled: false });
	test('gambar batu dan keterangan peta tetap tampil', async ({ page }) => {
		await page.goto('/');
		await expect(page.locator('.stage img')).toBeVisible();
		await page.goto('/peta');
		await expect(page.locator('.notices .notice')).toBeVisible();
	});
});

test('cari kota: ketik, pilih dengan keyboard, lalu panel menyebut kotanya', async ({ page }) => {
	await page.goto('/peta');
	const box = page.getByRole('combobox', { name: 'Cari kota atau kabupaten' });
	await box.fill('bogor');
	const options = page.getByRole('option');
	await expect(options.first()).toContainText('Kota Bogor');
	const { violations } = await new AxeBuilder({ page }).include('.search').analyze();
	expect(violations.map(({ id }) => id)).toEqual([]);

	await page.keyboard.press('ArrowDown');
	await expect(options.nth(1)).toHaveAttribute('aria-selected', 'true');
	await page.keyboard.press('ArrowUp');
	await page.keyboard.press('Enter');
	await expect(options).toHaveCount(0);
	await expect(page.locator('.panel h3')).toHaveText('Kota Bogor');
	await expect(page.locator('.panel h3')).toBeFocused();
	await expect(page.locator('.panel')).toContainText('bukan hanya Kota Bogor');
	await expect(page).toHaveURL('/peta?cell=r05c12');

	// Menutup panel mengembalikan fokus ke pencarian.
	await page.keyboard.press('Escape');
	await expect(box).toBeFocused();

	// Kota lain di sel yang sama tetap mengganti judul panel.
	await box.fill('depok');
	await options.first().click();
	await expect(page.locator('.panel h3')).toHaveText('Kota Depok');
});

test('cari kota: tidak ada hasil, dan Esc menutup daftar tanpa menutup panel', async ({ page }) => {
	await page.setViewportSize({ width: 375, height: 800 });
	await page.goto('/en/map?cell=r05c12');
	await expect(page.locator('.panel')).toBeVisible();
	await page.keyboard.press('Escape');
	const box = page.getByRole('combobox', { name: 'Find a city or regency' });
	await box.fill('zzzz');
	await expect(page.locator('.search [role=status]')).toHaveText('No place found. Check the spelling.');
	await box.fill('solo');
	await expect(page.getByRole('option').first()).toContainText('Surakarta City');
	await page.keyboard.press('Escape');
	await expect(page.getByRole('option')).toHaveCount(0);
	await expect(box).toHaveValue('solo');
});

test('peta 2D: pilih sel, perbesar, dan kembali ke globe', async ({ page }) => {
	await page.goto('/peta');
	await page.getByRole('button', { name: 'Peta 2D' }).click();
	const jakarta = page.locator('[data-cell="r05c12"]');
	await jakarta.click({ force: true });
	await expect(page.locator('.panel')).toContainText('Sekitar Jakarta');
	const before = (await jakarta.boundingBox())!.width;
	await page.getByRole('button', { name: 'Perbesar' }).click();
	expect((await jakarta.boundingBox())!.width).toBeGreaterThan(before * 1.4);
	await page.getByRole('button', { name: 'Globe' }).click();
	await expect(page.locator('[data-cell]')).toHaveCount(0);
});

test('W-8: gerak dikurangi tidak menjalankan animasi', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/');
	await expect(page.locator('.note').first()).toBeAttached();
	await page.waitForTimeout(1500);
	const shot = () => page.locator('.stage canvas').screenshot();
	const first = await shot();
	await page.waitForTimeout(700);
	expect((await shot()).equals(first)).toBe(true);
	// Sedikit gulir di dalam bagian yang sama tidak mengubah gambar.
	const anchor = () => page.locator('.note').first().getAttribute('style');
	const before = await anchor();
	await page.mouse.wheel(0, 120);
	await page.waitForTimeout(500);
	expect(await anchor()).toBe(before);
});

/** Jumlah piksel berisi di kanvas butiran judul. */
const grains = (page: Page) =>
	page.locator('.title canvas').evaluate((node) => {
		const canvas = node as HTMLCanvasElement;
		if (!canvas.width || !canvas.height) return 0;
		const { data } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height);
		return data.filter((value, i) => i % 4 === 3 && value > 0).length;
	});

test('W-12: judul larut saat digulir, tetap terbaca, dan utuh lagi', async ({ page }) => {
	await page.goto('/');
	const title = page.getByRole('heading', { level: 1, name: 'Di bawah kita, bumi tidak pernah diam.' });
	await expect(page.locator('.note').first()).toBeAttached();
	expect(await grains(page)).toBe(0);
	await page.evaluate(() => scrollTo(0, innerHeight * 0.2));
	await expect.poll(() => grains(page)).toBeGreaterThan(500);
	await expect(title).toHaveCount(1);
	await page.evaluate(() => scrollTo(0, 0));
	await expect.poll(() => grains(page)).toBe(0);
});

test('W-12: gerak dikurangi tidak memakai butiran dan tidak menahan teks', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/');
	await expect(page.locator('.note').first()).toBeAttached();
	await page.evaluate(() => scrollTo(0, innerHeight * 0.2));
	await page.waitForTimeout(300);
	expect(await grains(page)).toBe(0);
	const method = page.locator('#cara p').first();
	expect(await method.evaluate((node) => getComputedStyle(node).opacity)).toBe('1');
});

test('W-11: meninggalkan halaman melepas konteks WebGL', async ({ page }) => {
	await page.goto('/');
	await expect(page.locator('.note').first()).toBeAttached();
	const canvas = await page.locator('.stage canvas').elementHandle();
	await page.locator('header').getByRole('link', { name: 'Metode' }).click();
	await expect(page).toHaveURL('/metode');
	const lost = () =>
		canvas!.evaluate((node) => (node as HTMLCanvasElement).getContext('webgl2')?.isContextLost());
	await expect.poll(lost).toBe(true);
});
