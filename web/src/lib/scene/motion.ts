/** Hitungan gerak cerita. Tidak bergantung pada WebGL. */

/** Naik halus dari 0 ke 1 saat `t` bergerak dari `from` ke `to`. */
export function sweep(from: number, to: number, t: number): number {
	const x = Math.min(Math.max((t - from) / (to - from), 0), 1);
	return x * x * (3 - 2 * x);
}

/** Posisi scroll menjadi waktu cerita: `i` saat bagian ke-`i` tepat di atas layar. */
export function storyTime(scroll: number, tops: number[]): number {
	const last = tops.length - 1;
	if (scroll <= tops[0]) return 0;
	for (let i = 0; i < last; i++) {
		if (scroll < tops[i + 1]) return i + (scroll - tops[i]) / (tops[i + 1] - tops[i]);
	}
	return last;
}

/**
 * Geseran batu pada jarak `distance` dari patahan (0 tepi, 1 jauh).
 * Selama tertahan, tepi diam dan batu melengkung. Saat lepas, tepi menyusul.
 */
export function blockShift(distance: number, load: number, slip: number): number {
	return load * (distance + (1 - distance) * slip);
}
