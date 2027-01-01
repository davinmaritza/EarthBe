<script lang="ts">
	import { onMount } from 'svelte';
	import type { ExploreState } from '#lib/explore.svelte.js';
	import { parseCell } from '#lib/grid.js';
	import { texts } from '#lib/i18n/index.js';
	import { SCALE_COLORS, probabilityClass } from '#lib/scale.js';

	interface Props {
		explore: ExploreState;
		zoom: number;
		onpick: (cellId: string) => void;
	}
	let { explore, zoom, onpick }: Props = $props();

	const t = $derived(texts[explore.locale].explore);
	const chosen = $derived(explore.cellId ? parseCell(explore.cellId) : null);
	let land = $state('');
	let scroller: HTMLElement;

	onMount(async () => {
		// Garis pantai cukup besar, jadi dimuat hanya saat peta 2D dipakai.
		const { default: coast } = await import('#lib/data/coast.json');
		land = coast.region
			.map((ring) => {
				let path = '';
				for (let i = 0; i < ring.length; i += 2) path += `${i ? 'L' : 'M'}${ring[i]} ${-ring[i + 1]}`;
				return `${path}Z`;
			})
			.join('');
	});

	/** Setelah diperbesar, sel terpilih atau tengah Indonesia tetap di tengah. */
	$effect(() => {
		const scale = zoom;
		const [lon, lat] = chosen ? [chosen.west + 0.5, chosen.south + 0.5] : [118, -2.5];
		if (scale === 1) return;
		scroller.scrollLeft = ((lon - 88) / 60) * scroller.scrollWidth - scroller.clientWidth / 2;
		scroller.scrollTop = ((13 - lat) / 31) * scroller.scrollHeight - scroller.clientHeight / 2;
	});

	function pick(event: MouseEvent) {
		const id = (event.target as Element).getAttribute('data-cell');
		if (id) onpick(id);
	}
</script>

<!-- Dengan keyboard, sel dipilih lewat tabel. Di sini tombol panah menggeser peta. -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div class="flat" role="group" aria-label={t.flat} tabindex="0" bind:this={scroller}>
	<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
	<svg viewBox="88 -13 60 31" style:--zoom={zoom} aria-hidden="true" onclick={pick}>
		<!-- svg di dalam memotong gambar tepat di tepi peta. -->
		<svg viewBox="88 -13 60 31" x="88" y="-13" width="60" height="31">
		<rect class="sea" x="88" y="-13" width="60" height="31" />
		<path class="land" d={land} />
		<g class="cells">
			{#each explore.forecast?.cells ?? [] as cell (cell.id)}
				<rect
					data-cell={cell.id}
					x={cell.lon - 0.5}
					y={-cell.lat - 0.5}
					width="1"
					height="1"
					fill={SCALE_COLORS[probabilityClass(cell.probability, explore.horizon)]}
				/>
			{/each}
		</g>
		<path class="shore" d={land} />
		{#each explore.events?.events ?? [] as quake (quake.id)}
			<circle
				class={{ chosen: quake.id === explore.eventId }}
				cx={quake.lon}
				cy={-quake.lat}
				r={0.12 * 1.6 ** (quake.magnitude - 4)}
			/>
		{/each}
		{#if chosen}
			<rect class="frame" x={chosen.west} y={-chosen.south - 1} width="1" height="1" />
		{/if}
		</svg>
	</svg>
</div>

<style>
	.flat {
		display: grid;
		overflow: auto;
		background: var(--basalt);
		scrollbar-color: var(--line-strong) transparent;
	}

	.flat:focus-visible {
		outline-offset: -4px;
	}

	.flat > svg {
		width: calc(100% * var(--zoom));
		height: calc(100% * var(--zoom));
	}

	.sea {
		fill: #28312f;
	}

	.land {
		fill: #5c4f3e;
	}

	.cells rect {
		fill-opacity: 0.88;
		stroke: var(--basalt);
		stroke-width: 0.06;
		cursor: pointer;
	}

	.shore,
	.frame,
	circle {
		fill: none;
		pointer-events: none;
		vector-effect: non-scaling-stroke;
	}

	.shore {
		stroke: var(--paper);
		stroke-opacity: 0.55;
		stroke-width: 0.75px;
	}

	.frame {
		stroke: var(--paper);
		stroke-width: 3px;
	}

	circle {
		stroke: var(--paper);
		stroke-width: 1.5px;
	}

	circle.chosen {
		stroke: var(--ember);
		stroke-width: 3px;
	}
</style>
