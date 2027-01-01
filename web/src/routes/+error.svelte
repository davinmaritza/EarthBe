<script lang="ts">
	import { page } from '$app/state';
	import { localeOf, paths, texts } from '#lib/i18n/index.js';

	const locale = $derived(localeOf(page.url.pathname));
	const t = $derived(texts[locale].error);
	const missing = $derived(page.status === 404);
</script>

<svelte:head>
	<title>{missing ? t.missing : t.broken} EarthBe</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<main>
	<h1>{missing ? t.missing : t.broken}</h1>
	<p>{missing ? t.missingBody : t.brokenBody}</p>
	<p class="links">
		<a href={paths[locale].home}>{t.home}</a>
		<a href={paths[locale].map}>{t.map}</a>
	</p>
</main>

<style>
	main {
		display: flex;
		flex-direction: column;
		justify-content: center;
		min-height: 100vh;
		min-height: 100svh;
		padding: 2rem var(--edge);
	}

	h1 {
		max-width: 12em;
		font-size: var(--text-title);
		line-height: 1.05;
	}

	p {
		max-width: 34rem;
		margin-top: 1.5rem;
		color: var(--ink-muted);
	}

	.links {
		display: flex;
		flex-wrap: wrap;
		gap: 0 2rem;
	}

	a {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		color: var(--ink);
	}
</style>
