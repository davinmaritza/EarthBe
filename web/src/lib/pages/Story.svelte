<script lang="ts">
	import { onMount } from 'svelte';
	import Meta from '#lib/components/Meta.svelte';
	import Explore from '#lib/components/Explore.svelte';
	import SiteHeader from '#lib/components/SiteHeader.svelte';
	import Stage from '#lib/components/Stage.svelte';
	import Title from '#lib/components/Title.svelte';
	import Words from '#lib/components/Words.svelte';
	import { startExplore } from '#lib/data.svelte.js';
	import { decimal, whole } from '#lib/format.js';
	import { paths, texts, type Locale } from '#lib/i18n/index.js';
	import { reveal } from '#lib/reveal.js';
	import { storyTime, sweep } from '#lib/scene/motion.js';
	import type { Anchor, World } from '#lib/scene/world.js';
	import { viewQuery } from '#lib/view.js';

	let { locale }: { locale: Locale } = $props();
	// svelte-ignore state_referenced_locally
	const explore = startExplore(locale);
	const t = $derived(texts[locale].story);

	let story: HTMLElement;
	let stage: Stage;
	let world = $state.raw<World>();
	let anchors = $state.raw<Anchor[]>([]);
	let time = $state(0);
	/** Cerita sudah lewat, jadi header tidak lagi menutupi bacaan. */
	let past = $state(false);

	const night = $derived(sweep(2.38, 2.6, time));
	const recorded = $derived(explore.model?.catalog.m5_since_1976);
	/** Teks memudar sebelum menyentuh header. */
	const fade = (section: number) => 1 - sweep(0.14, 0.24, time - section);
	const skill = (horizon: 7 | 30) =>
		decimal((explore.model?.horizons[horizon].test.brier_skill ?? 0) * 100, locale);

	onMount(() => {
		function readScroll() {
			const tops = [...story.querySelectorAll<HTMLElement>(':scope > section')].map(
				(section) => section.offsetTop + story.offsetTop
			);
			time = storyTime(window.scrollY, tops);
			past = window.scrollY > story.offsetTop + story.offsetHeight - 72;
		}
		readScroll();
		addEventListener('scroll', readScroll, { passive: true });
		addEventListener('resize', readScroll);
		return () => {
			removeEventListener('scroll', readScroll);
			removeEventListener('resize', readScroll);
		};
	});
</script>

<Meta {locale} page="home" />

<div style:display="contents" style:--night="{night * 100}%">
	<SiteHeader
		{locale}
		page="home"
		floating
		night={night > 0.5}
		hidden={past}
		query={viewQuery(explore)}
	/>
</div>

<main>
	<div
		class="story"
		bind:this={story}
		style:--night="{night * 100}%"
		style:--focus={night > 0.5 ? 'var(--ember)' : 'var(--magma)'}
	>
		<div class="stage">
			<noscript><img src="/rock.jpg" alt="" width="680" height="640" /></noscript>
			<Stage
				bind:this={stage}
				bind:world
				{explore}
				{time}
				onanchors={(next) => (anchors = next)}
			/>

			<div class={['notes', { open: time > 0.55 && time < 1.3 }]} aria-hidden="true">
				{#each anchors as anchor, i (i)}
					<p class="note" style:--i={i} style:transform="translate({anchor.x}px, {anchor.y}px)">
						<span><b>{t.notes[i].title}</b>{t.notes[i].detail}</span>
					</p>
				{/each}
			</div>
		</div>

		<section class="opening" id="pembuka">
			<div>
				<Title text={t.opening} progress={Math.min(Math.max((time - 0.015) / 0.23, 0), 1)} />
				<p class="lead" style:opacity={fade(0)}>{t.lead}</p>
			</div>
		</section>

		<section class="side">
			<div {@attach reveal} style:opacity={fade(1)}>
				<h2><Words text={t.split} /></h2>
				<p>{t.splitBody}</p>
				<dl>
					{#each t.notes as note (note.title)}
						<dt>{note.title}</dt>
						<dd>{note.detail}</dd>
					{/each}
				</dl>
			</div>
		</section>

		<section class="side">
			<div {@attach reveal} style:opacity={fade(2)}>
				<h2><Words text={t.fault} /></h2>
				<p>{t.faultBody}</p>
			</div>
		</section>

		<section class="side night-text">
			<div {@attach reveal} style:opacity={fade(3)}>
				<h2><Words text={t.merge(recorded ? whole(recorded, locale) : null)} /></h2>
				<p>{t.mergeBody}</p>
			</div>
		</section>

		<section class="data night-text" id="peta" aria-label={t.data}>
			<Explore
				{explore}
				onzoom={world && ((factor) => world?.zoom(factor))}
				onreset={() => world?.reset()}
				onfocus={(lat, lon) => world?.focus(lat, lon)}
				onclosed={() => stage.focus()}
			/>
		</section>
	</div>

	<section class="method" id="cara" {@attach reveal}>
		<h2><Words text={t.method} /></h2>
		<div class="columns">
			<p>{t.methodBody}</p>
			<p>
				{#if explore.model}{t.methodScore(skill(7), skill(30))}{/if}
				{t.methodLimit}
			</p>
		</div>
		<p class="more"><a href={paths[locale].method}>{t.methodLink}</a></p>
	</section>

	<section class="ready" {@attach reveal}>
		<h2><Words text={t.ready} /></h2>
		<ul>
			{#each t.readyList as item, i (item)}<li style:--i={i}>{item}</li>{/each}
		</ul>
		<p>
			{t.official}
			<a href="https://www.bmkg.go.id">BMKG</a>.
		</p>
	</section>
</main>

<footer>
	<p>{texts[locale].footer}</p>
</footer>

<style>
	.story {
		position: relative;
		/* Butiran judul boleh melewati tepi layar tanpa menambah lebar halaman. */
		overflow-x: clip;
		background: color-mix(in oklab, var(--basalt) var(--night), var(--paper));
	}

	.stage {
		position: sticky;
		top: 0;
		height: 100vh;
		height: 100svh;
		overflow: hidden;
	}

	.stage img {
		position: absolute;
		top: 13vh;
		right: 9vw;
		width: auto;
		height: 79vh;
	}

	.notes {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}

	.note {
		position: absolute;
		top: 0;
		left: 0;
		font: 400 var(--text-label) / 1.4 var(--font-mono);
	}

	.note span {
		position: absolute;
		left: 0.5rem;
		width: 11.5rem;
		padding-left: 2.25rem;
		color: var(--ink-muted);
		transform: translateY(-0.55rem);
		opacity: 0;
		transition: opacity 300ms cubic-bezier(0.16, 1, 0.3, 1);
	}

	/* Garisnya menjalar dari batu, lalu teksnya menyusul. */
	.open .note span {
		opacity: 1;
		transition: opacity 500ms cubic-bezier(0.16, 1, 0.3, 1) calc(var(--i) * 140ms + 180ms);
	}

	.note span::before {
		content: '';
		position: absolute;
		top: 0.5rem;
		left: 0;
		width: 1.75rem;
		border-top: 1px solid var(--line-strong);
		transform: scaleX(0);
		transform-origin: left;
		transition: transform 600ms cubic-bezier(0.16, 1, 0.3, 1) calc(var(--i) * 140ms + 180ms);
	}

	.open .note span::before {
		transform: none;
	}

	.note b {
		display: block;
		color: var(--ink);
		font-weight: 600;
	}

	.story section {
		position: relative;
		display: flex;
		flex-direction: column;
		justify-content: center;
		min-height: 100vh;
		min-height: 100svh;
		padding: 5rem var(--edge) clamp(2rem, 7vh, 5rem);
		pointer-events: none;
	}

	.story section + section {
		margin-top: 60vh;
	}

	.story .opening {
		margin-top: -100vh;
		margin-top: -100svh;
		justify-content: flex-end;
	}

	.night-text {
		color: var(--paper);
	}

	.night-text p {
		color: var(--basalt-muted);
	}

	.story .data {
		height: 100vh;
		height: 100svh;
		min-height: 34rem;
		padding: 0;
	}

	/* Paragraf menyusul judulnya. */
	section p,
	section li {
		transition:
			opacity 700ms cubic-bezier(0.16, 1, 0.3, 1) calc(260ms + var(--i, 0) * 60ms),
			transform 900ms cubic-bezier(0.16, 1, 0.3, 1) calc(260ms + var(--i, 0) * 60ms);
	}

	:global(.waiting) p,
	:global(.waiting) li {
		opacity: 0;
		transform: translateY(1.25rem);
		transition: none;
	}

	section .lead {
		animation: follow 900ms cubic-bezier(0.16, 1, 0.3, 1) 480ms backwards;
		transition: none;
	}

	@keyframes follow {
		from {
			opacity: 0;
			transform: translateY(1.25rem);
		}
	}

	.lead {
		max-width: 21em;
		margin-top: 1.5rem;
		color: var(--ink-muted);
		font-size: clamp(1.25rem, 0.95vw, 1.75rem);
		line-height: 1.45;
	}

	.side > div {
		max-width: min(27rem, 36vw);
	}

	.side h2,
	.method h2,
	.ready h2 {
		font-size: var(--text-title);
		line-height: 1.05;
	}

	h2 + p {
		margin-top: 1.5rem;
		text-wrap: pretty;
	}

	dl {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	.method,
	.ready {
		position: relative;
		padding: clamp(4rem, 12vh, 8rem) var(--edge);
	}

	.method {
		--focus: var(--ember);
		border-top: 1px solid var(--basalt-line);
		background: var(--basalt);
		color: var(--paper);
	}

	.columns {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr));
		gap: 1.5rem 4rem;
		max-width: 64rem;
		margin-top: 2rem;
	}

	.columns p {
		max-width: 65ch;
		text-wrap: pretty;
	}

	.more {
		margin-top: 2rem;
	}

	.ready ul {
		max-width: 65ch;
		margin: 2rem 0;
		padding: 0;
		list-style: none;
	}

	.ready li {
		padding: 0.75rem 0;
		border-top: 1px solid var(--line);
	}

	footer {
		padding: 1.5rem var(--edge);
		border-top: 1px solid var(--line);
		color: var(--ink-muted);
		font-size: var(--text-small);
	}

	@media (max-width: 800px) {
		/* Tidak ada ruang di samping objek, jadi keterangan lapisan pindah ke teks. */
		.notes {
			display: none;
		}

		.stage img {
			top: 4.5rem;
			right: 10vw;
			width: 80vw;
			height: auto;
		}

		dl {
			position: static;
			display: grid;
			grid-template-columns: auto 1fr;
			gap: 0.25rem 1rem;
			width: auto;
			height: auto;
			margin: 1.25rem 0 0;
			clip-path: none;
			white-space: normal;
			font: 400 var(--text-label) / 1.5 var(--font-mono);
		}

		dt {
			font-weight: 600;
		}

		dd {
			margin: 0;
			color: var(--ink-muted);
		}

		.story .side {
			justify-content: flex-end;
		}

		.side > div {
			max-width: 34rem;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.note span,
		.open .note span,
		.note span::before,
		section p,
		section li {
			transition: none;
		}

		:global(.waiting) p,
		:global(.waiting) li {
			opacity: 1;
			transform: none;
		}

		section .lead {
			animation: none;
		}
	}
</style>
