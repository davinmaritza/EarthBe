import { onMount } from 'svelte';
import { createApi } from './api';
import { ExploreState } from './explore.svelte';
import type { Locale } from './i18n';

/** Membuat keadaan peta, memuat datanya, lalu memperbarui tiap menit selama halaman terbuka. */
export function startExplore(locale: Locale): ExploreState {
	const explore = new ExploreState(
		createApi(import.meta.env.PUBLIC_API_URL ?? 'http://127.0.0.1:8080'),
		Date.now,
		locale
	);
	onMount(() => {
		explore.load();
		const refresh = setInterval(() => {
			if (!document.hidden) explore.load();
		}, 60_000);
		return () => clearInterval(refresh);
	});
	return explore;
}
