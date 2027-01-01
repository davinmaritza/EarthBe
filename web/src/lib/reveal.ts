/**
 * Menahan isi sampai masuk layar, lalu memunculkannya satu kali.
 * Tanpa JavaScript kelasnya tidak pernah terpasang, jadi teks tetap terbaca.
 */
export function reveal(node: HTMLElement): () => void {
	node.classList.add('waiting');
	const observer = new IntersectionObserver(
		([entry]) => {
			if (!entry.isIntersecting) return;
			node.classList.remove('waiting');
			observer.disconnect();
		},
		{ rootMargin: '0px 0px -14% 0px' }
	);
	observer.observe(node);
	return () => observer.disconnect();
}
