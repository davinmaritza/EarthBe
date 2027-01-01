import { replaceState } from '$app/navigation';
import { onMount } from 'svelte';
import { createApi } from './api';
import { ExploreState } from './explore.svelte';
import type { Locale } from './i18n';
import { readView, viewQuery } from './view';

/**
 * Membuat keadaan peta, memuat datanya, lalu memperbarui tiap menit selama halaman terbuka.
 * Sel dan rentang waktu dibaca dari alamat dan ditulis kembali ke sana.
 */
export function startExplore(locale: Locale): ExploreState {
	const explore = new ExploreState(
		createApi(import.meta.env.PUBLIC_API_URL ?? 'http://127.0.0.1:8080'),
		Date.now,
		locale
	);
	let restored = $state(false);

	onMount(() => {
		const view = readView(location.search);
		explore.horizon = view.horizon;
		if (view.cellId) explore.select(view.cellId);
		explore.load();
		// Alamat baru boleh diubah setelah router SvelteKit siap.
		const ready = setTimeout(() => (restored = true));
		const refresh = setInterval(() => {
			if (!document.hidden) explore.load();
		}, 60_000);
		return () => {
			clearTimeout(ready);
			clearInterval(refresh);
		};
	});

	$effect(() => {
		if (!restored) return;
		const query = viewQuery(explore, location.search);
		if (query !== location.search) replaceState(location.pathname + query + location.hash, {});
	});
	return explore;
}
