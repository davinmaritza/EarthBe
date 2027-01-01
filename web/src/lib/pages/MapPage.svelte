<script lang="ts">
	import Meta from '#lib/components/Meta.svelte';
	import Explore from '#lib/components/Explore.svelte';
	import SiteHeader from '#lib/components/SiteHeader.svelte';
	import Stage from '#lib/components/Stage.svelte';
	import { startExplore } from '#lib/data.svelte.js';
	import { texts, type Locale } from '#lib/i18n/index.js';
	import type { World } from '#lib/scene/world.js';
	import { viewQuery } from '#lib/view.js';

	let { locale }: { locale: Locale } = $props();
	// svelte-ignore state_referenced_locally
	const explore = startExplore(locale);
	const t = $derived(texts[locale].map);

	let stage: Stage;
	let world = $state.raw<World>();
</script>

<Meta {locale} page="map" />

<SiteHeader {locale} page="map" floating night query={viewQuery(explore)} />

<main>
	<h1 class="sr-only">{t.heading}</h1>
	<Stage bind:this={stage} bind:world {explore} time={4} />
	<Explore
		{explore}
		onzoom={world && ((factor) => world?.zoom(factor))}
		onreset={() => world?.reset()}
		onfocus={(lat, lon) => world?.focus(lat, lon)}
		onclosed={() => stage.focus()}
	/>
</main>

<style>
	main {
		--focus: var(--ember);
		position: relative;
		height: 100vh;
		height: 100svh;
		min-height: 34rem;
		overflow: hidden;
		background: var(--basalt);
	}

	/* Di atas kanvas, hanya daftar dan kontrol yang menangkap tetikus. */
	main :global(.explore) {
		pointer-events: none;
	}
</style>
