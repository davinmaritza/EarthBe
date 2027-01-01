<script lang="ts">
	import { onMount } from 'svelte';
	import type { ExploreState } from '#lib/explore.svelte.js';
	import { parseCell } from '#lib/grid.js';
	import { texts } from '#lib/i18n/index.js';
	import { probabilityClass } from '#lib/scale.js';
	import type { Anchor, World } from '#lib/scene/world.js';

	interface Props {
		explore: ExploreState;
		/** Waktu cerita. 4 berarti globe data. */
		time: number;
		world?: World;
		onanchors?: (anchors: Anchor[]) => void;
	}
	let { explore, time, world = $bindable(), onanchors }: Props = $props();

	let canvas: HTMLCanvasElement;
	let stats = $state('');
	const open = $derived(time > 3.7 && !explore.flat);

	export const focus = () => canvas.focus({ preventScroll: true });

	$effect(() => world?.setProgress(time));
	$effect(() => {
		const { forecast, horizon } = explore;
		if (!forecast) return;
		world?.setClasses(forecast.cells.map((cell) => probabilityClass(cell.probability, horizon)));
	});
	$effect(() => world?.setEvents(explore.events?.events ?? []));
	$effect(() => world?.highlight(explore.cellId, explore.eventId));

	onMount(() => {
		let stopped = false;
		// Three.js dimuat terpisah supaya teks tampil lebih dulu.
		import('#lib/scene/world.js')
			.then(({ createWorld }) => {
				if (stopped) return;
				const measure = new URLSearchParams(location.search).has('ukur');
				world = createWorld({
					canvas,
					reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
					onAnchors: (next) => onanchors?.(next),
					onPick(cellId) {
						explore.select(cellId);
						const cell = parseCell(cellId);
						if (cell) world?.reveal(cell.south + 0.5, cell.west + 0.5);
					},
					onStats: measure
						? (fps, triangles) => (stats = `${fps.toFixed(0)} fps, ${triangles} segitiga`)
						: undefined
				});
				// Sel dari alamat dipilih sebelum globe ada, jadi globe diarahkan sekarang.
				const chosen = explore.cellId && parseCell(explore.cellId);
				if (chosen) world.focus(chosen.south + 0.5, chosen.west + 0.5);
			})
			.catch((error) => {
				console.warn('Adegan 3D tidak bisa dimuat:', error);
				explore.globeFailed = true;
			});
		return () => {
			stopped = true;
			world?.dispose();
			world = undefined;
		};
	});

	function onkeydown(event: KeyboardEvent) {
		const turns: Record<string, [number, number]> = {
			ArrowUp: [3, 0],
			ArrowDown: [-3, 0],
			ArrowLeft: [0, -3],
			ArrowRight: [0, 3]
		};
		if (turns[event.key]) world?.turn(...turns[event.key]);
		else if (event.key === '+' || event.key === '=') world?.zoom(1.25);
		else if (event.key === '-') world?.zoom(0.8);
		else if (event.key === 'Enter') world?.pickCenter();
		else return;
		event.preventDefault();
	}
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions, a11y_no_interactive_element_to_noninteractive_role -->
<canvas
	bind:this={canvas}
	class={{ open, ready: world, failed: explore.globeFailed }}
	tabindex={open ? 0 : -1}
	aria-hidden={!open}
	role="application"
	aria-label={texts[explore.locale].explore.globe}
	{onkeydown}
></canvas>
{#if stats}<output>{stats}</output>{/if}

<style>
	canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		opacity: 0;
	}

	canvas.ready {
		opacity: 1;
		transition: opacity 500ms cubic-bezier(0.16, 1, 0.3, 1);
	}

	@media (prefers-reduced-motion: reduce) {
		canvas.ready {
			transition: none;
		}
	}

	canvas.open {
		cursor: grab;
		/* Geser tegak tetap menggulir halaman. */
		touch-action: pan-y;
	}

	canvas.open:active {
		cursor: grabbing;
	}

	canvas:focus-visible {
		outline-offset: -4px;
	}

	canvas.failed {
		visibility: hidden;
	}

	output {
		position: absolute;
		right: var(--edge);
		top: 4.5rem;
		padding: 0.25rem 0.5rem;
		background: var(--paper);
		color: var(--ink);
		font: 400 var(--text-label) / 1.4 var(--font-mono);
		font-variant-numeric: tabular-nums;
	}
</style>
