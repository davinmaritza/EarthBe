<script lang="ts">
	/** Diagram reliabilitas dengan sumbu logaritmik, karena sebagian besar peluang sangat kecil. */
	import type { Horizon } from '#lib/api.js';
	import { percent, whole } from '#lib/format.js';
	import { texts, type Locale } from '#lib/i18n/index.js';
	import type { ReliabilityBin } from '#lib/server/model.js';

	interface Props {
		bins: ReliabilityBin[];
		horizon: Horizon;
		locale: Locale;
	}
	let { bins, horizon, locale }: Props = $props();

	const t = $derived(texts[locale].method);
	const ticks = [0.0001, 0.001, 0.01, 0.1, 1];
	const LEFT = 52;
	const SIZE = 300;
	const x = (value: number) => LEFT + (1 + Math.log10(value) / 4) * SIZE;
	const y = (value: number) => 12 - (Math.log10(value) / 4) * SIZE;
	const tick = (value: number) =>
		`${new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(value * 100)}%`;
	/** Titik tanpa kejadian tidak punya tempat di sumbu logaritmik, tetapi tetap ada di tabel. */
	const shown = $derived(bins.filter((bin) => bin.observed > 0));
	let active = $state<ReliabilityBin | null>(null);
</script>

<figure>
	<figcaption>{t.chart(horizon)}</figcaption>
	<div class="plot">
		<svg viewBox="0 0 368 362" role="img" aria-label={t.chart(horizon)}>
			{#each ticks as value (value)}
				<line class="grid" x1={x(value)} x2={x(value)} y1="12" y2={12 + SIZE} />
				<line class="grid" x1={LEFT} x2={LEFT + SIZE} y1={y(value)} y2={y(value)} />
				<text x={x(value)} y={SIZE + 30} text-anchor={value === 1 ? 'end' : 'middle'}>{tick(value)}</text>
				<text x={LEFT - 8} y={y(value) + 4} text-anchor="end">{tick(value)}</text>
			{/each}
			<line class="ideal" x1={x(0.0001)} y1={y(0.0001)} x2={x(1)} y2={y(1)} />
			<text
				class="note"
				x={x(0.0012)}
				y={y(0.0012) - 18}
				transform="rotate(-45 {x(0.0012)} {y(0.0012) - 18})"
				text-anchor="middle">{t.perfect}</text
			>
			{#each shown as bin (bin.from)}
				<circle class="dot" cx={x(bin.forecast)} cy={y(bin.observed)} r={bin === active ? 7 : 5} />
				<circle
					class="hit"
					role="presentation"
					cx={x(bin.forecast)}
					cy={y(bin.observed)}
					r="15"
					onpointerenter={() => (active = bin)}
					onpointerleave={() => (active = null)}
				/>
			{/each}
			<text class="axis" x={LEFT + SIZE / 2} y="354" text-anchor="middle">{t.forecastAxis}</text>
			<text class="axis" transform="translate(10 {12 + SIZE / 2}) rotate(-90)" text-anchor="middle">
				{t.observedAxis}
			</text>
		</svg>
		{#if active}
			<p
				class="tip"
				style:left="{Math.min((x(active.forecast) / 368) * 100, 72)}%"
				style:top="{(y(active.observed) / 362) * 100}%"
			>
				{t.forecastAxis}: <b>{percent(active.forecast, locale)}</b><br />
				{t.observedAxis}: <b>{percent(active.observed, locale)}</b><br />
				{t.count}: {whole(active.count, locale)}
			</p>
		{/if}
	</div>

	<details>
		<summary>{t.showTable}</summary>
		<table>
			<thead>
				<tr>
					<th scope="col">{t.forecastAxis}</th>
					<th scope="col">{t.observedAxis}</th>
					<th scope="col">{t.count}</th>
				</tr>
			</thead>
			<tbody>
				{#each bins as bin (bin.from)}
					<tr>
						<td>{percent(bin.forecast, locale)}</td>
						<td>{percent(bin.observed, locale)}</td>
						<td>{whole(bin.count, locale)}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</details>
</figure>

<style>
	figure {
		min-width: 0;
		margin: 0;
	}

	figcaption {
		margin-bottom: 0.75rem;
		font-weight: 600;
	}

	.plot {
		position: relative;
		max-width: 30rem;
	}

	svg {
		display: block;
		width: 100%;
	}

	text {
		fill: var(--ink-muted);
		font: 400 11px var(--font-mono);
	}

	.axis {
		fill: var(--ink);
		font: 400 13px var(--font-body);
	}

	.grid {
		stroke: var(--line);
	}

	.ideal {
		stroke: var(--line-strong);
		stroke-width: 1.5;
		stroke-dasharray: 5 4;
	}

	.dot {
		fill: var(--magma);
		stroke: var(--paper);
		stroke-width: 2;
	}

	.hit {
		fill: transparent;
	}

	.tip {
		position: absolute;
		width: max-content;
		max-width: 14rem;
		padding: 0.5rem 0.75rem;
		border: 1px solid var(--line-strong);
		border-radius: 2px;
		background: var(--paper);
		font-size: var(--text-small);
		line-height: 1.5;
		pointer-events: none;
		transform: translate(-50%, calc(-100% - 0.75rem));
	}

	summary {
		display: inline-flex;
		align-items: center;
		min-height: 2.75rem;
		font-size: var(--text-small);
		text-decoration: underline;
		text-underline-offset: 0.2em;
		cursor: pointer;
	}

	table {
		width: 100%;
		max-width: 30rem;
		border-collapse: collapse;
		font-size: var(--text-small);
		font-variant-numeric: tabular-nums;
	}

	th,
	td {
		padding: 0.4rem 0 0.4rem 0.75rem;
		border-bottom: 1px solid var(--line);
		text-align: right;
	}

	th:first-child,
	td:first-child {
		padding-left: 0;
		text-align: left;
	}
</style>
