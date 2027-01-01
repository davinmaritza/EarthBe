<script lang="ts">
	import { paths, texts, type Locale, type Page } from '#lib/i18n/index.js';
	import Logo from './Logo.svelte';

	interface Props {
		locale: Locale;
		page: Page;
		/** Melayang di atas isi halaman. */
		floating?: boolean;
		night?: boolean;
		hidden?: boolean;
		/** Pilihan peta yang dibawa saat bahasa diganti, misalnya `?cell=r05c12`. */
		query?: string;
	}
	let { locale, page, floating = false, night = false, hidden = false, query = '' }: Props = $props();

	const t = $derived(texts[locale].nav);
	const other = $derived(locale === 'id' ? 'en' : 'id');
	/** Di beranda, pilihan sel ada di bagian peta. */
	const kept = $derived(query && page === 'home' ? `${query}#peta` : query);
</script>

<header class={{ floating, night, hidden }}>
	<a class="brand" href={paths[locale].home}><Logo />EarthBe</a>
	<nav aria-label={t.label}>
		{#if page === 'home'}
			<a href="#peta">{t.jump}</a>
		{:else}
			<a href={paths[locale].map} aria-current={page === 'map' ? 'page' : undefined}>{t.map}</a>
		{/if}
		<a href={paths[locale].method} aria-current={page === 'method' ? 'page' : undefined}>
			{t.method}
		</a>
		<a
			href="{paths[other][page]}{kept}"
			hreflang={other}
			lang={other}
			aria-label={t.otherLabel}>{t.other}</a
		>
	</nav>
</header>

<style>
	header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		height: 4.5rem;
		padding: 0 var(--edge);
	}

	.floating {
		position: fixed;
		z-index: 2;
		inset: 0 0 auto;
		pointer-events: none;
		transition: color 220ms;
		/* Batu dan gempa lewat di belakang menu. Warnanya mengikuti latar cerita. */
		background: linear-gradient(
			color-mix(in oklab, var(--basalt) var(--night, 100%), var(--paper)) 60%,
			transparent
		);
	}

	.night {
		--focus: var(--ember);
		color: var(--paper);
	}

	.hidden {
		visibility: hidden;
	}

	a {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-width: 1.5rem;
		min-height: 2.75rem;
		pointer-events: auto;
	}

	a[aria-current] {
		font-weight: 600;
		text-decoration-thickness: 2px;
	}

	nav {
		display: flex;
		gap: clamp(0.75rem, 3vw, 2rem);
		white-space: nowrap;
		font-size: var(--text-small);
	}

	.brand {
		gap: 0.5rem;
		font-family: var(--font-title);
		font-size: 1.25rem;
		font-weight: 600;
		text-decoration: none;
	}

	@media (prefers-reduced-motion: reduce) {
		.floating {
			transition: none;
		}
	}
</style>
