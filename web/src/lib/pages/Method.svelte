<script lang="ts">
	import Reliability from '#lib/components/Reliability.svelte';
	import SiteHeader from '#lib/components/SiteHeader.svelte';
	import { date, decimal, percent, whole } from '#lib/format.js';
	import { texts, type Locale } from '#lib/i18n/index.js';
	import type { ModelSummary } from '#lib/server/model.js';

	let { locale, model }: { locale: Locale; model: ModelSummary } = $props();

	const t = $derived(texts[locale].method);
	const horizons = [7, 30] as const;
	/** Skor boleh sangat kecil, jadi tidak memakai aturan "< 0,1%" untuk peluang. */
	const score = (value: number) => `${decimal(value * 100, locale)}%`;
	const quiet = $derived(score(1 - model.horizons[7].positiveRate));
	const highest = $derived(model.horizons[30].reliability.at(-1));
</script>

<svelte:head>
	<title>{t.title}</title>
	<meta name="description" content={t.description} />
</svelte:head>

<SiteHeader {locale} page="method" />

<main>
	<h1>{t.heading}</h1>
	<p class="lead">{t.lead}</p>

	<section>
		<h2>{t.scope}</h2>
		<p>{t.scopeBody}</p>
		<p>{t.scopeNot}</p>
	</section>

	<section>
		<h2>{t.data}</h2>
		<p>{t.dataBody(whole(model.events, locale), date(model.catalogEnd, locale))}</p>
		<p>{t.dataLimit}</p>
	</section>

	<section>
		<h2>{t.steps}</h2>
		<ol>
			{#each t.stepList as step (step.title)}
				<li><b>{step.title}.</b> {step.body}</li>
			{/each}
		</ol>
		<p>{t.sourcesBody}</p>
	</section>

	<section>
		<h2>{t.score}</h2>
		<p>{t.scoreBody(model.trainYears, model.testYears)}</p>
		<table>
			<caption class="sr-only">{t.scoreTable}</caption>
			<thead>
				<tr>
					<th scope="col">{t.measure}</th>
					{#each horizons as horizon (horizon)}
						<th scope="col">{texts[locale].explore.days(horizon)}</th>
					{/each}
				</tr>
			</thead>
			<tbody>
				<tr>
					<th scope="row">{t.skill}</th>
					{#each horizons as horizon (horizon)}<td>{score(model.horizons[horizon].skill)}</td>{/each}
				</tr>
				<tr>
					<th scope="row">{t.range}</th>
					{#each horizons as horizon (horizon)}
						<td>
							{t.to(score(model.horizons[horizon].skillLow), score(model.horizons[horizon].skillHigh))}
						</td>
					{/each}
				</tr>
				<tr>
					<th scope="row">{t.ratio}</th>
					{#each horizons as horizon (horizon)}
						<td>{score(model.horizons[horizon].ratio)}</td>
					{/each}
				</tr>
			</tbody>
		</table>
		<p>{t.scoreVerdict}</p>
	</section>

	<section class="wide">
		<h2>{t.reliability}</h2>
		<p>{t.reliabilityBody}</p>
		<div class="charts">
			{#each horizons as horizon (horizon)}
				<Reliability bins={model.horizons[horizon].reliability} {horizon} {locale} />
			{/each}
		</div>
	</section>

	<section>
		<h2>{t.accuracy}</h2>
		<p>{t.accuracyBody(quiet.slice(0, -1))}</p>
	</section>

	<section>
		<h2>{t.limits}</h2>
		<ul>
			{#if highest}
				<li>
					{t.highLimit(
						`${whole(highest.from * 100, locale)}%`,
						percent(highest.forecast, locale),
						percent(highest.observed, locale)
					)}
				</li>
			{/if}
			{#each t.limitList as limit (limit)}<li>{limit}</li>{/each}
		</ul>
		<p class="version">{t.version(model.version, date(model.trainedAt, locale))}</p>
		<p>{t.official} <a href="https://www.bmkg.go.id">BMKG</a>.</p>
	</section>
</main>

<footer>
	<p>{texts[locale].footer}</p>
</footer>

<style>
	main {
		padding: clamp(2rem, 8vh, 6rem) var(--edge) 6rem;
	}

	h1 {
		max-width: 12em;
		font-size: clamp(2.5rem, 6vw, 5rem);
		line-height: 1;
	}

	.lead {
		max-width: 34rem;
		margin-top: 1.5rem;
		color: var(--ink-muted);
		font-size: 1.25rem;
		line-height: 1.5;
	}

	section {
		max-width: 65ch;
		margin-top: clamp(3rem, 8vh, 5rem);
	}

	.wide {
		max-width: 68rem;
	}

	.wide p {
		max-width: 65ch;
	}

	h2 {
		margin-bottom: 1rem;
		font-size: clamp(1.625rem, 2.6vw, 2.25rem);
		line-height: 1.15;
	}

	section p {
		text-wrap: pretty;
	}

	section p + p,
	table + p,
	ol + p,
	ul + p {
		margin-top: 1rem;
	}

	ol,
	ul {
		margin: 0;
		padding-left: 1.25rem;
	}

	li + li {
		margin-top: 0.75rem;
	}

	table {
		width: 100%;
		margin-top: 1.5rem;
		border-collapse: collapse;
		font-size: var(--text-small);
		font-variant-numeric: tabular-nums;
	}

	th,
	td {
		padding: 0.625rem 0 0.625rem 0.75rem;
		border-bottom: 1px solid var(--line);
		text-align: right;
		vertical-align: top;
	}

	th:first-child {
		padding-left: 0;
		text-align: left;
	}

	tbody th {
		font-weight: 400;
	}

	thead th {
		border-color: var(--line-strong);
	}

	.charts {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 20rem), 1fr));
		gap: 2.5rem 4rem;
		margin-top: 2rem;
	}

	.version {
		color: var(--ink-muted);
	}

	footer {
		padding: 1.5rem var(--edge);
		border-top: 1px solid var(--line);
		color: var(--ink-muted);
		font-size: var(--text-small);
	}
</style>
