/**
 * Bentuk prosedural potongan bumi: tiga lapisan batu yang pas satu sama lain.
 * Skala kedalaman tidak nyata. Berkas ini tidak bergantung pada WebGL.
 */
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js';

export interface LayerMesh {
	positions: Float32Array;
	indices: number[];
	/** Titik sebelum indeks ini membentuk permukaan atas. */
	topEnd: number;
	/** Titik mulai indeks ini membentuk permukaan bawah. */
	bottomStart: number;
}

/** `top` dan `bottom` adalah kedalaman dalam satuan adegan. */
export const LAYERS = [
	{ name: 'tanah', top: 0, bottom: 0.3, sideSteps: 4 },
	{ name: 'kerak', top: 0.3, bottom: 1.2, sideSteps: 11 },
	{ name: 'mantel', top: 1.2, bottom: 2.4, sideSteps: 14 }
] as const;

const SEGMENTS = 72;
const RINGS = 18;
const noise = new ImprovedNoise();

/** Jari-jari tepi pada sudut dan kedalaman tertentu, mengecil ke bawah. */
function edgeRadius(angle: number, depth: number): number {
	const taper = Math.pow(1 - Math.pow(depth / 2.6, 1.6), 0.75);
	const x = Math.cos(angle);
	const z = Math.sin(angle);
	const broad = noise.noise(x * 1.4 + 3.3, depth * 1.1 + 0.7, z * 1.4 + 5.1);
	const rough = noise.noise(x * 6 + 1.7, depth * 5 + 2.3, z * 6 + 8.9);
	return (0.08 + 1.55 * taper) * (1 + 0.3 * broad + 0.16 * rough);
}

/** Tinggi permukaan. Berbukit di atas, hampir rata di batas antar lapisan. */
function surfaceHeight(x: number, z: number, depth: number): number {
	const relief = 0.1 + 0.32 * Math.max(0, 1 - depth / 0.3);
	const hills = noise.noise(x * 1.1 + 4.2, depth + 0.4, z * 1.1 + 2.6);
	const bumps = noise.noise(x * 3.7 + 9.1, depth + 6.3, z * 3.7 + 1.2);
	return -depth + relief * (hills + 0.35 * bumps);
}

/** Titik pada permukaan: `reach` 0 di pusat dan 1 di tepi. */
export function surfacePoint(
	reach: number,
	angle: number,
	depth: number
): [x: number, y: number, z: number] {
	const radius = reach * edgeRadius(angle, depth);
	const x = Math.cos(angle) * radius;
	const z = Math.sin(angle) * radius;
	return [x, surfaceHeight(x, z, depth), z];
}

export function buildLayer(index: number): LayerMesh {
	const { top, bottom, sideSteps } = LAYERS[index];

	// Satu jalur dari pusat atas, turun di sisi, lalu kembali ke pusat bawah.
	const path: [reach: number, depth: number][] = [];
	for (let i = 1; i <= RINGS; i++) path.push([i / RINGS, top]);
	for (let i = 1; i <= sideSteps; i++) path.push([1, top + ((bottom - top) * i) / sideSteps]);
	for (let i = RINGS - 1; i >= 1; i--) path.push([i / RINGS, bottom]);

	const positions: number[] = [...surfacePoint(0, 0, top)];
	for (const [reach, depth] of path) {
		for (let s = 0; s < SEGMENTS; s++) {
			positions.push(...surfacePoint(reach, (s / SEGMENTS) * Math.PI * 2, depth));
		}
	}
	const last = positions.length / 3;
	positions.push(...surfacePoint(0, 0, bottom));

	const indices: number[] = [];
	const at = (ring: number, s: number) => 1 + ring * SEGMENTS + (s % SEGMENTS);
	for (let s = 0; s < SEGMENTS; s++) {
		indices.push(0, at(0, s + 1), at(0, s));
		for (let ring = 0; ring < path.length - 1; ring++) {
			indices.push(at(ring, s), at(ring + 1, s + 1), at(ring + 1, s));
			indices.push(at(ring, s), at(ring, s + 1), at(ring + 1, s + 1));
		}
		indices.push(last, at(path.length - 1, s), at(path.length - 1, s + 1));
	}

	return {
		positions: new Float32Array(positions),
		indices,
		topEnd: 1 + RINGS * SEGMENTS,
		bottomStart: 1 + (RINGS + sideSteps - 1) * SEGMENTS
	};
}

/** Geseran vertikal tiap lapisan untuk kemajuan scroll 0 sampai 1. */
export function layerOffsets(progress: number): number[] {
	const t = Math.min(Math.max(progress, 0), 1);
	const eased = t * t * (3 - 2 * t);
	return [0.62 * eased, 0, 0 - 0.62 * eased];
}
