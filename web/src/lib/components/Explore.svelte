<script lang="ts">
	import type { Horizon, QuakeEvent } from '#lib/api.js';
	import type { ExploreState } from '#lib/explore.svelte.js';
	import { age, decimal, depthClass, placeName, whole, wib } from '#lib/format.js';
	import { cellAt } from '#lib/grid.js';
	import { paths, texts } from '#lib/i18n/index.js';
	import { SCALE_COLORS, legend } from '#lib/scale.js';
	import CellPanel from './CellPanel.svelte';
	import CellTable from './CellTable.svelte';
	import CitySearch from './CitySearch.svelte';
	import FlatMap from './FlatMap.svelte';

	interface Props {
		explore: ExploreState;
		/** Kosong bila adegan 3D tidak tersedia. */
		onzoom?: (factor: number) => void;
		onreset?: () => void;
		onfocus?: (lat: number, lon: number) => void;
		/** Dipanggil setelah panel ditutup, untuk mengembalikan fokus. */
		onclosed?: () => void;
	}
	let { explore, onzoom, onreset, onfocus, onclosed }: Props = $props();

	const horizons: Horizon[] = [7, 30];
	const { locale } = $derived(explore);
	const t = $derived(texts[locale].explore);
	const failed = $derived(explore.forecastFailed || explore.eventsFailed);
	let opener: HTMLElement | null = null;
	let flatZoom = $state(1);

	function zoom(factor: number) {
		if (explore.flat) flatZoom = Math.min(Math.max(flatZoom * factor, 1), 5);
		else onzoom?.(factor);
	}

	function reset() {
		if (explore.flat) flatZoom = 1;
		else onreset?.();
	}

	function choose(event: QuakeEvent, button: HTMLElement) {
		opener = button;
		explore.select(cellAt(event.lat, event.lon), event.id);
		onfocus?.(event.lat, event.lon);
	}

	function close() {
		explore.select(null);
		if (opener) opener.focus();
		else onclosed?.();
		opener = null;
	}
</script>

<svelte:window
	onkeydown={(event) => {
		if (event.key === 'Escape' && explore.cellId) close();
	}}
/>

<div class="explore">
	<div class="list">
		<CitySearch
			{locale}
			onchoose={(city, label, input) => {
				opener = input;
				explore.select(cellAt(city.lat, city.lon), null, label);
				onfocus?.(city.lat, city.lon);
			}}
		/>
		<fieldset class="tabs">
			<legend class="sr-only">{t.lists}</legend>
			{#each [['quakes', t.quakesTab], ['cells', t.cellsTab]] as const as [value, label] (value)}
				<label>
					<input
						type="radio"
						name="daftar"
						{value}
						checked={explore.list === value}
						onchange={() => (explore.listChosen = value)}
					/>
					<span>{label}</span>
				</label>
			{/each}
		</fieldset>

		{#if explore.list === 'cells'}
			<h2>{t.cells}</h2>
			<p class="hint">{t.cellsHint(explore.horizon)}</p>
			{#if explore.forecast}
				<CellTable
					{explore}
					onchoose={(row, button) => {
						opener = button;
						explore.select(row.id);
						onfocus?.(row.lat, row.lon);
					}}
				/>
			{:else}
				<p>{explore.forecastFailed ? texts[locale].panel.forecastFailed : t.loadingForecast}</p>
			{/if}
		{:else}
			<h2>{t.quakes}</h2>
			<p class="hint">{t.quakesHint}</p>
			{@render quakes()}
		{/if}
	</div>

	{#snippet quakes()}
		{#if explore.events?.events.length}
			<ol>
				{#each explore.events.events as event (event.id)}
					<li>
						<button
							type="button"
							aria-pressed={explore.eventId === event.id}
							onclick={({ currentTarget }) => choose(event, currentTarget)}
						>
							<b>M{decimal(event.magnitude, locale)}</b>
							<span class="place">{placeName(event.place, locale)}</span>
							<span class="meta">
								{wib(event.time, locale)},
								{event.depth_km === null ? '' : `${whole(event.depth_km, locale)} km, `}{depthClass(
									event.depth_km,
									locale
								)}
							</span>
						</button>
					</li>
				{/each}
			</ol>
		{:else if explore.events}
			<p>{t.noQuakes}</p>
		{:else if explore.eventsFailed}
			<p>{t.noList}</p>
		{:else}
			<p>{t.loadingQuakes}</p>
			<div class="skeleton" aria-hidden="true">
				{#each { length: 5 } as _, i (i)}<i></i>{/each}
			</div>
		{/if}
	{/snippet}

	{#if explore.flat}
		<div class={['flat-area', { narrow: explore.cellId }]}>
			<FlatMap {explore} zoom={flatZoom} onpick={(id) => explore.select(id)} />
		</div>
	{/if}

	<div class="notices">
		<noscript><p class="notice">{t.needsScript}</p></noscript>
		{#if failed}
			<div class="notice" role="alert">
				<p>
					{explore.events || explore.forecast
						? t.partlyFailed
						: t.failed}
					{t.official} <a href="https://www.bmkg.go.id">BMKG</a>.
				</p>
				<button type="button" class="button" disabled={explore.loading} onclick={() => explore.load()}>
					{explore.loading ? t.loading : t.retry}
				</button>
			</div>
		{/if}
		{#if explore.forecastStale}
			<p class="notice">
				{t.forecastStale(age(explore.forecastAge, locale))}
			</p>
		{/if}
		{#if explore.eventsStale}
			<p class="notice">{t.eventsStale}</p>
		{/if}
	</div>

	{#if explore.cellId}
		<div class="detail">
			{#key `${explore.cellId} ${explore.place}`}<CellPanel {explore} onclose={close} />{/key}
		</div>
	{/if}

	<div class="bar">
		<fieldset>
			<legend>{t.horizon}</legend>
			{#each horizons as horizon (horizon)}
				<label>
					<input type="radio" name="rentang" value={horizon} bind:group={explore.horizon} />
					<span>{t.days(horizon)}</span>
				</label>
			{/each}
		</fieldset>

		<ul class="legend" aria-label={t.legend(explore.horizon)}>
			{#each legend(explore.horizon, locale) as label, i (i)}
				<li><i style:background={SCALE_COLORS[i]}></i>{label}</li>
			{/each}
		</ul>

		<p class="origin">
			{#if explore.forecast}
				<a href={paths[locale].method}>{texts[locale].sources[explore.forecast.source]}</a>
				<span>{t.issued(age(explore.forecastAge, locale))}</span>
			{:else if !explore.forecastFailed}
				{t.loadingForecast}
			{/if}
		</p>

		{#if onzoom || explore.flat}
			<div class="zoom" role="group" aria-label={t.view}>
				<button type="button" aria-label={t.zoomOut} onclick={() => zoom(1 / 1.5)}>−</button>
				<button type="button" aria-label={t.zoomIn} onclick={() => zoom(1.5)}>+</button>
				<button type="button" onclick={reset}>{t.reset}</button>
				{#if !explore.globeFailed}
					<button type="button" onclick={() => (explore.flatChosen = !explore.flatChosen)}>
						{explore.flat ? t.toGlobe : t.toFlat}
					</button>
				{/if}
			</div>
		{/if}
	</div>

	<p class="sr-only" aria-live="polite">{explore.announcement}</p>
</div>

<style>
	.explore {
		position: absolute;
		inset: 0;
		display: grid;
		grid-template: 1fr auto / 22rem 1fr;
		grid-template-areas: 'list map' 'bar bar';
		color: var(--paper);
		font-size: var(--text-small);
		line-height: 1.5;
	}

	.list,
	.bar,
	.detail,
	.notice {
		pointer-events: auto;
	}

	.list {
		grid-area: list;
		min-height: 0;
		overflow-y: auto;
		padding: 4.5rem 1rem 1rem var(--edge);
		border-right: 1px solid var(--basalt-line);
		background: var(--basalt);
		scrollbar-color: var(--basalt-line) transparent;
	}

	.tabs {
		margin-bottom: 1rem;
	}

	.flat-area {
		grid-area: map;
		display: grid;
		min-width: 0;
		min-height: 0;
		padding: 4.5rem 1rem 4.5rem;
		background: var(--basalt);
		pointer-events: auto;
	}

	h2 {
		font-size: var(--text-heading);
		line-height: 1.25;
	}

	.hint {
		margin: 0.25rem 0 0.75rem;
		color: var(--basalt-muted);
	}

	ol,
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	ol button {
		display: grid;
		grid-template-columns: 3.25rem 1fr;
		width: 100%;
		padding: 0.625rem 0;
		border: 0;
		border-top: 1px solid var(--basalt-line);
		background: none;
		color: inherit;
		text-align: left;
	}

	ol b {
		grid-row: span 2;
		font: 500 1.25rem/1.2 var(--font-title);
		font-variant-numeric: tabular-nums;
	}

	.meta {
		color: var(--basalt-muted);
		font: 400 var(--text-label) / 1.5 var(--font-mono);
	}

	ol button[aria-pressed='true'] b,
	ol button[aria-pressed='true'] .place {
		color: var(--ember);
	}

	@media (hover: hover) {
		ol button:hover .place {
			text-decoration: underline;
			text-underline-offset: 0.2em;
		}
	}

	.skeleton i {
		display: block;
		height: 3.5rem;
		border-top: 1px solid var(--basalt-line);
		background: linear-gradient(var(--basalt-line), var(--basalt-line)) 3.25rem 1rem / 60% 0.6rem
			no-repeat;
	}

	.notices {
		grid-area: map;
		place-self: start center;
		display: grid;
		gap: 0.5rem;
		max-width: 34rem;
		padding: 4.5rem 1rem 0;
	}

	.notice {
		display: flex;
		align-items: center;
		gap: 1rem;
		padding: 0.625rem 1rem;
		border: 1px solid var(--ember);
		border-radius: 2px;
		background: var(--basalt);
	}

	.button {
		flex: none;
		min-height: 2.75rem;
		padding: 0 1rem;
		border: 1px solid var(--ember);
		border-radius: 2px;
		background: var(--ember);
		color: var(--ink);
		font-weight: 600;
	}

	.button:disabled {
		background: none;
		color: var(--basalt-muted);
	}

	.detail {
		grid-area: map;
		place-self: end;
		width: min(21rem, 100%);
		max-height: calc(100% - 5.5rem);
		margin: 0 var(--edge) 1rem 0;
		overflow-y: auto;
	}

	/* Peta menyempit supaya sel terpilih tidak tertutup panel. */
	.flat-area.narrow {
		padding-right: calc(22rem + var(--edge));
	}

	.bar {
		position: relative;
		grid-area: bar;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 2rem;
		padding: 0.75rem var(--edge);
		border-top: 1px solid var(--basalt-line);
		background: var(--basalt);
	}

	fieldset {
		display: flex;
		align-items: center;
		margin: 0;
		padding: 0;
		border: 0;
	}

	legend {
		float: left;
		padding: 0 0.75rem 0 0;
	}

	fieldset label {
		position: relative;
	}

	label span {
		display: grid;
		padding: 0 0.75rem;
		place-items: center;
		min-width: 4.75rem;
		min-height: 2.75rem;
		border: 1px solid var(--line-strong);
		border-radius: 2px;
	}

	label + label span {
		margin-left: -1px;
	}

	input {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		margin: 0;
		opacity: 0;
	}

	input:checked + span {
		border-color: var(--paper);
		background: var(--paper);
		color: var(--ink);
		font-weight: 600;
	}

	input:focus-visible + span {
		outline: 2px solid var(--ember);
		outline-offset: 2px;
	}

	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 0.875rem;
		font: 400 var(--text-label) / 1.4 var(--font-mono);
	}

	.legend li {
		display: flex;
		align-items: center;
		gap: 0.375rem;
	}

	.legend i {
		width: 0.875rem;
		height: 0.875rem;
		border: 1px solid var(--line-strong);
	}

	.origin {
		display: flex;
		flex-wrap: wrap;
		gap: 0 0.75rem;
		color: var(--basalt-muted);
	}

	.zoom {
		display: flex;
		position: absolute;
		left: 23rem;
		bottom: calc(100% + 1rem);
		gap: 0.25rem;
	}

	.zoom button {
		min-width: 2.75rem;
		min-height: 2.75rem;
		padding: 0 0.625rem;
		border: 1px solid var(--line-strong);
		border-radius: 2px;
		background: var(--basalt);
		color: inherit;
	}

	@media (max-width: 800px) {
		.explore {
			inset: 55% 0 0;
			grid-template: auto 1fr / 1fr;
			grid-template-areas: 'bar' 'list';
			background: var(--basalt);
		}

		.list {
			padding-top: 0.75rem;
			border: 0;
		}

		.bar {
			position: static;
			gap: 0.5rem 1rem;
			padding-block: 0.5rem;
		}

		legend {
			padding-right: 0.5rem;
		}

		.flat-area {
			position: absolute;
			inset: auto 0 100%;
			/* Peta mengisi 55% layar di atas lembar yang 45%. */
			height: calc(100% * 55 / 45);
			padding: 4.5rem 0 3.75rem;
		}

		.flat-area.narrow {
			padding-right: 0;
		}

		.zoom {
			left: auto;
			right: 1rem;
			bottom: calc(100% + 0.5rem);
		}

		.notices {
			position: absolute;
			inset: auto 0 100%;
			/* Ruang untuk tombol perbesar di bawahnya. */
			padding-block: 0 4rem;
		}

		.detail {
			grid-area: list;
			place-self: stretch;
			width: auto;
			max-height: none;
			margin: 0;
			z-index: 1;
			background: var(--basalt);
		}
	}
</style>
