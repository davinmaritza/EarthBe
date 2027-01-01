<script lang="ts">
	import type { ExploreState } from '#lib/explore.svelte.js';
	import { percent, ratio } from '#lib/format.js';
	import { boundsText, nearestPlace, parseCell } from '#lib/grid.js';
	import { paths, texts } from '#lib/i18n/index.js';
	import { onMount } from 'svelte';

	let { explore, onclose }: { explore: ExploreState; onclose?: () => void } = $props();

	let heading = $state<HTMLElement>();
	const bounds = $derived(explore.cellId ? parseCell(explore.cellId) : null);
	const { locale } = $derived(explore);
	const t = $derived(texts[locale].panel);

	onMount(() => heading?.focus({ preventScroll: true }));
</script>

{#if bounds}
	<section class="panel" aria-labelledby="judul-detail">
		<header>
			<div>
				<h3 id="judul-detail" tabindex="-1" bind:this={heading}>
					{explore.place ?? nearestPlace(bounds.south + 0.5, bounds.west + 0.5, locale)}
				</h3>
				<p class="mono">{boundsText(bounds, locale)}</p>
			</div>
			<button type="button" class="close" onclick={onclose} aria-label={t.close}>
				<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" /></svg>
			</button>
		</header>

		{#if explore.cell && explore.forecast}
			<p class="chance">
				<strong>{percent(explore.cell.probability, locale)}</strong>
				{t.chance(explore.horizon)}
			</p>
			<p>{ratio(explore.cell.probability, explore.cell.baseline, locale)}.</p>
		{:else if explore.forecastFailed}
			<p>{t.forecastFailed}</p>
		{:else}
			<p>{texts[locale].explore.loadingForecast}</p>
		{/if}

		{#if explore.place}
			<p>{t.wider(explore.place)}</p>
		{/if}

		<dl>
			{#if explore.detail}
				<div>
					<dt>{t.last30}</dt>
					<dd>{explore.detail.m45_last_30_days}</dd>
				</div>
				<div>
					<dt>{t.last365}</dt>
					<dd>{explore.detail.m45_last_365_days}</dd>
				</div>
			{:else}
				<div>
					<dt>{explore.detailFailed ? t.countsFailed : t.loadingCounts}</dt>
				</div>
			{/if}
			{#if explore.forecast}
				<div>
					<dt>{t.source}</dt>
					<dd><a href={paths[locale].method}>{texts[locale].sources[explore.forecast.source]}</a></dd>
				</div>
			{/if}
		</dl>

		<p class="caution">
			{t.caution}
			<a href="https://www.bmkg.go.id">BMKG</a>.
		</p>
	</section>
{/if}

<style>
	.panel {
		display: grid;
		gap: 0.75rem;
		padding: 1rem 1.25rem 1.25rem;
		border: 1px solid var(--basalt-line);
		border-radius: 2px;
		background: var(--basalt);
		color: var(--paper);
		font-size: var(--text-small);
		line-height: 1.5;
	}

	header {
		display: flex;
		justify-content: space-between;
		gap: 0.5rem;
	}

	h3 {
		font-size: var(--text-heading);
		line-height: 1.25;
	}

	.mono {
		margin-top: 0.25rem;
		color: var(--basalt-muted);
		font: 400 var(--text-label) / 1.4 var(--font-mono);
	}

	.close {
		flex: none;
		display: grid;
		place-items: center;
		width: 2.75rem;
		height: 2.75rem;
		margin: -0.5rem -0.75rem 0 0;
		border: 0;
		background: none;
		color: inherit;
	}

	.close svg {
		width: 1rem;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.5;
	}

	.chance strong {
		display: block;
		font: 500 3rem/1 var(--font-title);
		letter-spacing: -0.02em;
		font-variant-numeric: tabular-nums;
	}

	dl {
		display: grid;
		margin: 0;
		border-top: 1px solid var(--basalt-line);
	}

	dl div {
		display: flex;
		justify-content: space-between;
		gap: 1rem;
		padding: 0.4rem 0;
		border-bottom: 1px solid var(--basalt-line);
	}

	dt {
		color: var(--basalt-muted);
	}

	dd {
		margin: 0;
		text-align: right;
		font-variant-numeric: tabular-nums;
	}

	.caution {
		color: var(--basalt-muted);
	}
</style>
