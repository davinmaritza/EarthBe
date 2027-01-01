<script lang="ts">
	import Method from '#lib/pages/Method.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<Method locale="en" model={data.model} />
