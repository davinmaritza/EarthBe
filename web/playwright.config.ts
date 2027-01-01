import { defineConfig } from '@playwright/test';

/** Memakai Chrome yang sudah terpasang dan hasil `pnpm build`. API ditiru di dalam uji. */
export default defineConfig({
	testDir: 'e2e',
	fullyParallel: true,
	workers: 3,
	timeout: 30_000,
	reporter: 'list',
	use: {
		baseURL: 'http://localhost:4173',
		channel: 'chrome',
		viewport: { width: 1280, height: 800 },
		launchOptions: { args: ['--enable-gpu', '--use-angle=d3d11', '--enable-unsafe-swiftshader'] }
	},
	webServer: { command: 'pnpm preview --port 4173 --strictPort', port: 4173 }
});
