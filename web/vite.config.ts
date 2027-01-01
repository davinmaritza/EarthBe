import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	envPrefix: ['VITE_', 'PUBLIC_'],
	plugins: [
		sveltekit({
			compilerOptions: {
				// Mode runes untuk kode proyek, kecuali pustaka.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			// Halaman untuk alamat yang tidak ada.
			adapter: adapter({ fallback: '404.html' })
		})
	],
	test: { include: ['src/**/*.test.ts'] }
});
