<!-- Judul, keterangan, dan pratinjau saat tautan dibagikan. -->
<script lang="ts">
	import { paths, texts, type Locale, type Page } from '#lib/i18n/index.js';

	interface Props {
		locale: Locale;
		page: Page;
		/** Alamat situs. Pratinjau bergambar butuh alamat penuh, jadi dilewati bila kosong. */
		site?: string;
	}
	let { locale, page, site = import.meta.env.PUBLIC_SITE_URL ?? '' }: Props = $props();

	const base = $derived(site.replace(/\/$/, ''));
	const t = $derived(texts[locale][page]);
</script>

<svelte:head>
	<title>{t.title}</title>
	<meta name="description" content={t.description} />
	<meta property="og:type" content="website" />
	<meta property="og:site_name" content="EarthBe" />
	<meta property="og:title" content={t.title} />
	<meta property="og:description" content={t.description} />
	<meta property="og:locale" content={locale === 'id' ? 'id_ID' : 'en_US'} />
	{#if base}
		<meta property="og:url" content="{base}{paths[locale][page]}" />
		<meta property="og:image" content="{base}/og-{locale}.jpg" />
		<meta property="og:image:width" content="1200" />
		<meta property="og:image:height" content="630" />
		<meta property="og:image:alt" content={texts[locale].story.opening} />
		<meta name="twitter:card" content="summary_large_image" />
		<link rel="canonical" href="{base}{paths[locale][page]}" />
		<link rel="alternate" hreflang="id" href="{base}{paths.id[page]}" />
		<link rel="alternate" hreflang="en" href="{base}{paths.en[page]}" />
	{/if}
</svelte:head>
