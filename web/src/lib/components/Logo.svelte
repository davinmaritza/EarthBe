<!-- Lambang EarthBe: huruf E dari tiga lapisan yang bergeser. Masternya di docs/brand. -->
<svg viewBox="26 11 206 234" aria-hidden="true">
	<path
		fill="currentColor"
		d="M32 17L214.09 17L188.68 61L80 61L80 177L121.71 177L96.31 221L32 221ZM203.69 35L226 35L226 79L178.29 79ZM111.32 195L226 195L226 239L85.91 239Z"
	/>
	<path
		class="seam"
		d="M79 97L167.9 97L142.49 141L79 141ZM157.51 115L226 115L226 159L132.1 159Z"
	/>
</svg>

<style>
	svg {
		flex: none;
		width: auto;
		height: 1.75rem;
	}

	/* Di layar paling sempit, menu dan nama saja sudah memenuhi baris. */
	@media (max-width: 22rem) {
		svg {
			display: none;
		}
	}

	.seam {
		fill: var(--focus, var(--magma));
	}
</style>
