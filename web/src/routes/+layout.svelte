<script lang="ts">
	import '@fontsource-variable/schibsted-grotesk/wght.css';
	import '@fontsource-variable/source-serif-4/opsz.css';
	import '@fontsource-variable/jetbrains-mono/wght.css';
	import '../app.css';
	import { page } from '$app/state';
	import { localeOf } from '#lib/i18n/index.js';
	import favicon from '#lib/assets/favicon.svg';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	$effect(() => {
		document.documentElement.lang = localeOf(page.url.pathname);
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

{@render children()}
