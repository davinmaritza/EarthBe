/** Dua blok batu di kedua sisi patahan naik. Satu lapisan terang memperlihatkan geserannya. */
import { BoxGeometry, BufferAttribute, Color, Group, Mesh, MeshStandardMaterial } from 'three';
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js';
import { blockShift } from './motion';
import { seeded } from './random';

const LENGTH = 1.55;
const HEIGHT = 1.5;
const DEPTH = 1.7;
const LAYERS = 12;
/** Kemiringan patahan: makin dalam makin ke kanan, jadi blok kanan naik di atasnya. */
const SLANT = 0.62;
const UP = { x: -SLANT / Math.hypot(SLANT, 1), y: 1 / Math.hypot(SLANT, 1) };
const SHIFT = 0.24;

const COLORS = [
	'#6a4a33', '#8d8272', '#a89d8b', '#857a6b', '#e0c89c', '#94897a',
	'#7a6f61', '#a09483', '#6f6456', '#5b463a', '#4b3a31', '#8f3517'
];
const noise = new ImprovedNoise();

interface Block {
	side: 1 | -1;
	rest: Float32Array;
	/** Jarak tiap titik dari patahan, 0 sampai 1. */
	distance: Float32Array;
	position: BufferAttribute;
}

function buildBlock(side: 1 | -1, material: MeshStandardMaterial): { block: Block; mesh: Mesh } {
	const box = new BoxGeometry(1, 1, 1, 14, LAYERS, 12);
	const geometry = box.toNonIndexed();
	box.dispose();
	const position = geometry.getAttribute('position') as BufferAttribute;
	const colors = new Float32Array(position.count * 3);
	const distance = new Float32Array(position.count);
	const random = seeded(side + 40);
	const color = new Color();

	for (let t = 0; t < position.count; t += 3) {
		const middle = (position.getY(t) + position.getY(t + 1) + position.getY(t + 2)) / 3;
		const isTop = middle > 0.4999;
		const layer = Math.min(Math.floor((0.5 - middle) * LAYERS), LAYERS - 1);
		color
			.set(isTop ? ['#7f8f4a', '#5d6f36', '#94995a'][t % 3 ? 0 : Math.floor(random() * 3)] : COLORS[layer])
			.multiplyScalar(0.92 + random() * 0.14);
		for (let i = t; i < t + 3; i++) color.toArray(colors, i * 3);
	}

	for (let i = 0; i < position.count; i++) {
		// Sumbu x kotak dibalik untuk blok kiri supaya tepi patahannya di 0.
		const away = side * position.getX(i) + 0.5;
		const level = position.getY(i) - 0.5;
		const y = level * HEIGHT;
		const z = position.getZ(i) * DEPTH;
		const plane = -SLANT * (y + HEIGHT / 2);
		const outer = side * LENGTH;
		const rough = 0.09 * noise.noise(y * 3 + 2.1, z * 3 + 7.7, side * 3.3);
		const x = plane + (outer - plane) * away + (away > 0.99 ? rough : 0);
		const hills =
			level > -0.0001
				? 0.1 * noise.noise(x * 1.5 + 8.2, 0.6, z * 1.5 + 1.1) +
					0.04 * noise.noise(x * 5 + 3.2, 0.2, z * 5 + 4.4)
				: 0;
		const face = Math.abs(z) > DEPTH / 2 - 0.001 ? 0.07 * noise.noise(x * 3.1, y * 3.1, z) : 0;
		position.setXYZ(i, x, y + hills, z + face);
		distance[i] = away;
	}
	geometry.setAttribute('color', new BufferAttribute(colors, 3));
	const mesh = new Mesh(geometry, material);
	// Geseran mengubah titik tiap frame, jadi batas lamanya tidak berlaku.
	mesh.frustumCulled = false;
	return {
		mesh,
		block: { side, rest: new Float32Array(position.array), distance, position }
	};
}

export function buildFault() {
	const group = new Group();
	const material = new MeshStandardMaterial({
		vertexColors: true,
		flatShading: true,
		roughness: 0.95
	});
	const blocks = ([-1, 1] as const).map((side) => {
		const { block, mesh } = buildBlock(side, material);
		group.add(mesh);
		return block;
	});
	let last = '';

	return {
		group,
		/** `load` adalah dorongan lempeng, `slip` adalah lepasnya patahan. Keduanya 0 sampai 1. */
		move(load: number, slip: number) {
			const key = `${load.toFixed(4)} ${slip.toFixed(4)}`;
			if (key === last) return;
			last = key;
			for (const { side, rest, distance, position } of blocks) {
				for (let i = 0; i < position.count; i++) {
					const shift = side * SHIFT * blockShift(distance[i], load, slip);
					position.setXY(i, rest[i * 3] + UP.x * shift, rest[i * 3 + 1] + UP.y * shift);
				}
				position.needsUpdate = true;
			}
		}
	};
}
