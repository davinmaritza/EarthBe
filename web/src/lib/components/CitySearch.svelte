<script lang="ts">
	import type { City } from '#lib/cities.js';
	import { texts, type Locale } from '#lib/i18n/index.js';

	interface Props {
		locale: Locale;
		onchoose: (city: City, label: string, input: HTMLElement) => void;
	}
	let { locale, onchoose }: Props = $props();

	const t = $derived(texts[locale].search);
	const id = $props.id();

	let data = $state.raw<typeof import('#lib/cities.js')>();
	let failed = $state(false);
	let query = $state('');
	let open = $state(false);
	let active = $state(0);
	let input: HTMLInputElement;
	let listbox = $state<HTMLElement>();

	const found = $derived(data?.searchCities(query) ?? []);
	const shown = $derived(open && found.length > 0);
	const message = $derived.by(() => {
		if (!open || !/[a-z0-9]/i.test(query)) return '';
		if (failed) return t.failed;
		if (!data) return t.loading;
		return found.length ? '' : t.none;
	});

	async function load() {
		if (data) return;
		failed = false;
		try {
			data = await import('#lib/cities.js');
		} catch {
			failed = true;
		}
	}

	function choose(city: City | undefined) {
		if (!city || !data) return;
		open = false;
		query = city.name;
		onchoose(city, data.cityLabel(city, locale), input);
	}

	function move(step: number) {
		if (!found.length) return;
		if (!open) open = true;
		else active = (active + step + found.length) % found.length;
	}

	function onkeydown(event: KeyboardEvent) {
		if (event.key === 'ArrowDown') move(1);
		else if (event.key === 'ArrowUp') move(-1);
		else if (event.key === 'Enter' && shown) choose(found[active]);
		else if (event.key === 'Escape' && open && query) {
			// Hanya daftar yang ditutup, bukan panel di sebelahnya.
			open = false;
			event.stopPropagation();
		} else return;
		event.preventDefault();
	}

	$effect(() => {
		if (shown) listbox?.children[active]?.scrollIntoView({ block: 'nearest' });
	});
</script>

<div class="search">
	<label for="{id}-input">{t.label}</label>
	<input
		id="{id}-input"
		bind:this={input}
		bind:value={query}
		type="text"
		role="combobox"
		autocomplete="off"
		autocapitalize="words"
		spellcheck="false"
		enterkeyhint="search"
		placeholder={t.example}
		aria-autocomplete="list"
		aria-expanded={shown}
		aria-controls="{id}-list"
		aria-activedescendant={shown ? `${id}-${active}` : undefined}
		onfocus={load}
		oninput={() => {
			open = true;
			active = 0;
			if (failed) load();
		}}
		onblur={() => (open = false)}
		{onkeydown}
	/>
	<!-- svelte-ignore a11y_click_events_have_key_events -->
	<ul id="{id}-list" role="listbox" aria-label={t.label} hidden={!shown} bind:this={listbox}>
		{#if data && shown}
			{#each found as city, i (data.cityLabel(city, 'id'))}
				<!-- Fokus tetap di kolom teks, jadi tekan tidak boleh memindahkannya. -->
				<li
					id="{id}-{i}"
					role="option"
					aria-selected={i === active}
					onmousedown={(event) => event.preventDefault()}
					onclick={() => choose(city)}
				>
					{data.cityLabel(city, locale)}
					<small>{city.seat && city.seat !== city.name ? `${city.seat}, ` : ''}{city.province}</small>
				</li>
			{/each}
		{/if}
	</ul>
	<p role="status">{message}</p>
</div>

<style>
	.search {
		position: relative;
		margin-bottom: 1rem;
	}

	label {
		display: block;
		margin-bottom: 0.375rem;
		font-weight: 600;
	}

	input {
		width: 100%;
		min-height: 2.75rem;
		padding: 0 0.75rem;
		border: 1px solid var(--line-strong);
		border-radius: 2px;
		background: none;
		color: inherit;
		/* Di bawah 16 px, Safari di iPhone memperbesar halaman saat kolom disentuh. */
		font-size: 1rem;
	}

	input::placeholder {
		color: var(--basalt-muted);
		opacity: 1;
	}

	input:focus-visible {
		outline: 2px solid var(--ember);
		outline-offset: 2px;
	}

	ul {
		max-height: 17rem;
		margin: 0.25rem 0 0;
		padding: 0;
		overflow-y: auto;
		border: 1px solid var(--line-strong);
		border-radius: 2px;
		list-style: none;
		scrollbar-color: var(--basalt-line) transparent;
	}

	li {
		padding: 0.5rem 0.75rem;
		cursor: pointer;
	}

	li + li {
		border-top: 1px solid var(--basalt-line);
	}

	small {
		display: block;
		color: var(--basalt-muted);
		font-size: var(--text-label);
	}

	li[aria-selected='true'] {
		background: var(--paper);
		color: var(--ink);
	}

	li[aria-selected='true'] small {
		color: var(--ink-muted);
	}

	@media (hover: hover) {
		li:hover:not([aria-selected='true']) {
			background: var(--basalt-line);
		}
	}

	p:not(:empty) {
		margin-top: 0.375rem;
		color: var(--basalt-muted);
	}
</style>
