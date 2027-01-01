<script lang="ts">
	import type { ExploreState } from '#lib/explore.svelte.js';
	import { decimal, percent } from '#lib/format.js';
	import { texts } from '#lib/i18n/index.js';
	import { cellRows, sortRows, type CellRow, type SortKey } from '#lib/table.js';

	interface Props {
		explore: ExploreState;
		onchoose: (row: CellRow, button: HTMLElement) => void;
	}
	let { explore, onchoose }: Props = $props();

	const { locale } = $derived(explore);
	const t = $derived(texts[locale].explore);
	const columns: { key: SortKey; label: 'place' | 'chance' | 'times' }[] = [
		{ key: 'place', label: 'place' },
		{ key: 'probability', label: 'chance' },
		{ key: 'times', label: 'times' }
	];

	let sortKey = $state<SortKey>('probability');
	let descending = $state(true);
	const rows = $derived(cellRows(explore.forecast?.cells ?? [], locale));
	const sorted = $derived(sortRows(rows, sortKey, descending));

	function sortBy(key: SortKey) {
		descending = key === sortKey ? !descending : key !== 'place';
		sortKey = key;
	}
</script>

<table>
	<caption class="sr-only">{t.cells}</caption>
	<thead>
		<tr>
			{#each columns as { key, label } (key)}
				<th
					scope="col"
					aria-sort={key === sortKey ? (descending ? 'descending' : 'ascending') : undefined}
				>
					<button type="button" onclick={() => sortBy(key)}>
						{t[label]}<i aria-hidden="true">{key !== sortKey ? '' : descending ? '↓' : '↑'}</i>
					</button>
				</th>
			{/each}
		</tr>
	</thead>
	<tbody>
		{#each sorted as row (row.id)}
			<tr>
				<th scope="row">
					<button
						type="button"
						class="cell"
						aria-pressed={explore.cellId === row.id}
						onclick={({ currentTarget }) => onchoose(row, currentTarget)}
					>
						{row.place}<small>{row.bounds}</small>
					</button>
				</th>
				<td>{percent(row.probability, locale)}</td>
				<td>{decimal(row.times, locale)}×</td>
			</tr>
		{/each}
	</tbody>
</table>

<style>
	table {
		width: 100%;
		border-collapse: collapse;
		font-variant-numeric: tabular-nums;
	}

	th {
		padding: 0;
		font-weight: 400;
		text-align: left;
	}

	thead th {
		position: sticky;
		top: var(--table-top, 0);
		background: var(--basalt);
		border-bottom: 1px solid var(--line-strong);
		vertical-align: bottom;
	}

	button {
		width: 100%;
		min-height: 2.75rem;
		padding: 0.375rem 0;
		border: 0;
		background: none;
		color: inherit;
		text-align: inherit;
	}

	thead button {
		color: var(--basalt-muted);
		line-height: 1.3;
	}

	thead th[aria-sort] button {
		color: var(--paper);
		font-weight: 600;
	}

	i {
		display: inline-block;
		min-width: 1em;
		font-style: normal;
		text-align: center;
	}

	td,
	thead th + th {
		padding-left: 0.5rem;
		text-align: right;
	}

	tbody tr {
		border-bottom: 1px solid var(--basalt-line);
	}

	small {
		display: block;
		color: var(--basalt-muted);
		font-size: var(--text-label);
	}

	.cell[aria-pressed='true'] {
		color: var(--ember);
	}

	@media (hover: hover) {
		button:hover {
			text-decoration: underline;
			text-underline-offset: 0.2em;
		}
	}
</style>
