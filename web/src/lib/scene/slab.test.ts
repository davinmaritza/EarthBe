import { describe, expect, it } from 'vitest';
import { LAYERS, buildLayer, layerOffsets, type LayerMesh } from './slab';

/** Volume bertanda. Positif berarti semua segitiga menghadap ke luar. */
function volume({ positions: p, indices }: LayerMesh): number {
	let total = 0;
	for (let i = 0; i < indices.length; i += 3) {
		const [a, b, c] = [indices[i] * 3, indices[i + 1] * 3, indices[i + 2] * 3];
		total +=
			p[a] * (p[b + 1] * p[c + 2] - p[b + 2] * p[c + 1]) +
			p[a + 1] * (p[b + 2] * p[c] - p[b] * p[c + 2]) +
			p[a + 2] * (p[b] * p[c + 1] - p[b + 1] * p[c]);
	}
	return total / 6;
}

function vertexKeys(mesh: LayerMesh, from: number, to: number): Set<string> {
	const keys = new Set<string>();
	for (let i = from; i < to; i++) {
		keys.add([0, 1, 2].map((axis) => mesh.positions[i * 3 + axis].toFixed(5)).join());
	}
	return keys;
}

describe('potongan bumi', () => {
	it.each(LAYERS.map((layer, i) => [layer.name, i] as const))(
		'lapisan %s tertutup rapat dan menghadap ke luar',
		(_, i) => {
			const mesh = buildLayer(i);
			const edges = new Set<string>();
			for (let t = 0; t < mesh.indices.length; t += 3) {
				for (let e = 0; e < 3; e++) {
					const edge = `${mesh.indices[t + e]}>${mesh.indices[t + ((e + 1) % 3)]}`;
					expect(edges.has(edge)).toBe(false);
					edges.add(edge);
				}
			}
			expect(edges.size).toBeGreaterThan(0);
			for (const edge of edges) expect(edges.has(edge.split('>').reverse().join('>'))).toBe(true);
			expect(volume(mesh)).toBeGreaterThan(0);
		}
	);

	it('dasar setiap lapisan sama dengan puncak lapisan di bawahnya', () => {
		for (let i = 0; i < LAYERS.length - 1; i++) {
			const upper = buildLayer(i);
			const lower = buildLayer(i + 1);
			const bottom = vertexKeys(upper, upper.bottomStart, upper.positions.length / 3);
			const top = vertexKeys(lower, 0, lower.topEnd);
			expect(bottom.size).toBeGreaterThan(0);
			expect(bottom).toEqual(top);
		}
	});
});

describe('jarak antar lapisan', () => {
	it('menempel saat cerita dimulai', () => {
		expect(layerOffsets(0)).toEqual([0, 0, 0]);
	});

	it('terbuka di kedua arah saat cerita selesai', () => {
		const [top, middle, bottom] = layerOffsets(1);
		expect(top).toBeGreaterThan(middle);
		expect(middle).toBeGreaterThan(bottom);
	});

	it('tidak melewati batas saat scroll memantul', () => {
		expect(layerOffsets(-0.2)).toEqual(layerOffsets(0));
		expect(layerOffsets(1.3)).toEqual(layerOffsets(1));
	});
});
