<!-- Teks yang naik kata demi kata dari balik garis. `enter`: langsung saat halaman dibuka. -->
<script lang="ts">
	let { text, enter = false }: { text: string; enter?: boolean } = $props();
	const words = $derived(text.split(/\s+/));
</script>

{#each words as word, i (i)}<span class={['word', { enter }]} style:--i={i}><span>{word}</span></span
	>{' '}{/each}

<style>
	.word {
		display: inline-block;
		/* Ruang untuk ekor huruf, supaya tidak terpotong oleh garisnya. */
		margin: -0.1em -0.06em -0.24em;
		padding: 0.1em 0.06em 0.24em;
		overflow: clip;
	}

	.word > span {
		display: inline-block;
		transition: transform 900ms cubic-bezier(0.16, 1, 0.3, 1) calc(var(--i) * 45ms);
	}

	:global(.waiting) .word > span {
		transform: translateY(125%);
		transition: none;
	}

	.enter > span {
		animation: rise 1100ms cubic-bezier(0.16, 1, 0.3, 1) calc(var(--i) * 70ms) backwards;
	}

	@keyframes rise {
		from {
			transform: translateY(125%);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.word > span,
		:global(.waiting) .word > span {
			transform: none;
			transition: none;
			animation: none;
		}
	}
</style>
