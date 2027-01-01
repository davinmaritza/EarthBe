<!-- Judul pembuka yang larut menjadi butiran tanah saat digulir. Teksnya tetap teks biasa. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { FRONT_ANGLE, crumble, frontAt, frontOrder } from '#lib/scene/dissolve.js';
	import { seeded } from '#lib/scene/random.js';
	import Words from './Words.svelte';

	interface Props {
		text: string;
		/** 0 utuh, 1 habis. */
		progress: number;
	}
	let { text, progress }: Props = $props();

	/** Ruang di sekitar judul tempat butiran melayang, dalam piksel. */
	const ROOM = { left: 40, top: 220, right: 420, bottom: 60 };
	const STEP = 2;
	const SOIL = ['#14110d', '#573b29', '#6a4a33', '#7f7567', '#5d6f36'];

	interface Grain {
		x: number;
		y: number;
		order: number;
		drift: number;
		lift: number;
		phase: number;
	}

	let heading: HTMLHeadingElement;
	let canvas: HTMLCanvasElement;
	/** Butiran dikelompokkan per warna supaya warna kanvas jarang diganti. */
	let grains: Grain[][] | null = null;
	let still = $state(false);
	const front = $derived(frontAt(progress) * 100);

	/** Menggambar judul di kanvas lain, lalu mengambil satu butiran per titik tinta. */
	function collect(): Grain[][] {
		const box = heading.getBoundingClientRect();
		const sheet = document.createElement('canvas');
		sheet.width = Math.ceil(box.width);
		sheet.height = Math.ceil(box.height);
		const ink = sheet.getContext('2d', { willReadFrequently: true })!;
		const style = getComputedStyle(heading);
		ink.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
		ink.letterSpacing = style.letterSpacing === 'normal' ? '0px' : style.letterSpacing;
		for (const word of heading.querySelectorAll<HTMLElement>('.word > span')) {
			const place = word.getBoundingClientRect();
			const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = ink.measureText('x');
			const baseline = place.top - box.top + (place.height - up - down) / 2 + up;
			ink.fillText(word.textContent ?? '', place.left - box.left, baseline);
		}
		const { data } = ink.getImageData(0, 0, sheet.width, sheet.height);
		const random = seeded(5);
		const found: Grain[][] = SOIL.map(() => []);
		for (let y = 0; y < sheet.height; y += STEP) {
			for (let x = 0; x < sheet.width; x += STEP) {
				if (data[(y * sheet.width + x) * 4 + 3] < 110) continue;
				found[Math.floor(random() * SOIL.length)].push({
					x,
					y,
					order: frontOrder(x, y, box.width, box.height) + (random() - 0.5) * 0.08,
					drift: 60 + random() * 300,
					lift: 20 + random() * 170,
					phase: random() * Math.PI * 2
				});
			}
		}
		return found;
	}

	function draw(at: number): void {
		const context = canvas.getContext('2d')!;
		// Titik nol kanvas ada di sudut judul, jadi penghapusan dimulai dari luar judul.
		context.clearRect(-ROOM.left, -ROOM.top, canvas.width, canvas.height);
		if (at <= 0 || at >= 1) return;
		if (!grains) {
			grains = collect();
			const ratio = Math.min(devicePixelRatio, 2);
			canvas.width = canvas.clientWidth * ratio;
			canvas.height = canvas.clientHeight * ratio;
			context.setTransform(ratio, 0, 0, ratio, ROOM.left * ratio, ROOM.top * ratio);
		}
		grains.forEach((group, color) => {
			context.fillStyle = SOIL[color];
			for (const { x, y, order, drift, lift, phase } of group) {
				const t = crumble(order, at);
				if (t <= 0 || t >= 1) continue;
				const far = t * t;
				context.globalAlpha = Math.min(1, (1 - t) * 1.6);
				const size = STEP * (1 - 0.35 * t);
				context.fillRect(
					x + drift * far + Math.sin(phase + t * 5) * 14 * t,
					y - lift * far + Math.cos(phase + t * 4) * 10 * t,
					size,
					size
				);
			}
		});
	}

	$effect(() => {
		if (!still) draw(progress);
	});

	onMount(() => {
		still = matchMedia('(prefers-reduced-motion: reduce)').matches;
		// Letak huruf berubah bersama lebar layar, jadi butirannya diambil ulang.
		const observer = new ResizeObserver(() => {
			grains = null;
			if (!still) draw(progress);
		});
		observer.observe(heading);
		return () => observer.disconnect();
	});
</script>

<div
	class="title"
	style:--front="{front}%"
	style:--angle="{FRONT_ANGLE}deg"
	style:opacity={still ? 1 - progress : undefined}
>
	<h1 bind:this={heading} class={{ crumbling: progress > 0 && !still }}>
		<Words {text} enter />
	</h1>
	<canvas
		bind:this={canvas}
		aria-hidden="true"
		style:left="{-ROOM.left}px"
		style:top="{-ROOM.top}px"
		style:width="calc(100% + {ROOM.left + ROOM.right}px)"
		style:height="calc(100% + {ROOM.top + ROOM.bottom}px)"
	></canvas>
</div>

<style>
	.title {
		position: relative;
		width: fit-content;
	}

	h1 {
		max-width: 6.3em;
		/* Masker memotong di tepi kotak, jadi ekor huruf perlu ruang. */
		margin-bottom: -0.25em;
		padding-bottom: 0.25em;
		font-size: var(--text-hero);
		line-height: 0.95;
	}

	.crumbling {
		mask-image: linear-gradient(
			var(--angle),
			transparent calc(var(--front) - 5%),
			#000 var(--front)
		);
	}

	canvas {
		position: absolute;
		max-width: none;
		pointer-events: none;
	}
</style>
