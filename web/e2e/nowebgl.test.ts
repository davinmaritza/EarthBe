import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { mockApi } from './api';

test.use({ launchOptions: { args: ['--disable-3d-apis'] } });

for (const path of ['/', '/peta']) {
	test(`W-7: tanpa WebGL, peta 2D dan tabel tampil di ${path}`, async ({ page }) => {
		await mockApi(page);
		await page.goto(path);
		await page.locator('.explore').scrollIntoViewIfNeeded();
		await expect(page.locator('[data-cell="r05c12"]')).toBeVisible();
		await expect(page.locator('tbody tr')).toHaveCount(912);
		await expect(page.locator('tbody tr').first()).toContainText('Sekitar Jakarta');
		await expect(page.getByRole('button', { name: 'Globe' })).toHaveCount(0);
		const { violations } = await new AxeBuilder({ page }).analyze();
		expect(violations.map(({ id }) => id)).toEqual([]);
	});
}
