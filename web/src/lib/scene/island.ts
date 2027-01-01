/** Potongan bumi yang melayang di pembuka: tiga lapisan, hutan, dan pecahan di dasarnya. */
import {
	BufferAttribute,
	BufferGeometry,
	Color,
	ConeGeometry,
	CylinderGeometry,
	Group,
	IcosahedronGeometry,
	InstancedMesh,
	Mesh,
	MeshStandardMaterial,
	Object3D,
	PointLight
} from 'three';
import { seeded } from './random';
import { LAYERS, buildLayer, layerOffsets, surfacePoint } from './slab';

const PALETTE = {
	moss: ['#7f8f4a', '#5d6f36', '#94995a'],
	soil: ['#6a4a33', '#573b29', '#7c5a3f'],
	crust: ['#9a9081', '#7f7567', '#b0a592'],
	mantle: ['#4b3a31', '#382a23', '#5b463a'],
	ember: ['#8f3517', '#6b2712', '#ad4a1d']
} as const;

function layerGeometry(index: number): BufferGeometry {
	const { positions, indices, topEnd, bottomStart } = buildLayer(index);
	const random = seeded(index + 11);
	const indexed = new BufferGeometry();
	indexed.setAttribute('position', new BufferAttribute(positions, 3));
	indexed.setIndex(indices);
	// Tiap segitiga punya titik sendiri supaya batu tampak bersudut.
	const geometry = indexed.toNonIndexed();
	indexed.dispose();
	geometry.computeVertexNormals();

	const colors = new Float32Array(indices.length * 3);
	const color = new Color();
	for (let t = 0; t < indices.length; t += 3) {
		const corners = [indices[t], indices[t + 1], indices[t + 2]];
		const isTop = corners.every((i) => i < topEnd);
		const isBottom = corners.every((i) => i >= bottomStart);
		const [x, height, z] = [0, 1, 2].map(
			(axis) => corners.reduce((sum, i) => sum + positions[i * 3 + axis], 0) / 3
		);

		let shades: readonly string[] = [PALETTE.soil, PALETTE.crust, PALETTE.mantle][index];
		if (index === 0 && isTop) shades = PALETTE.moss;
		if (index === 2 && isTop) shades = PALETTE.ember;
		// Sisi kerak diberi pita mendatar seperti lapisan endapan.
		const pick =
			index === 1 && !isTop && !isBottom
				? Math.abs(Math.floor(height * 9)) % 3
				: Math.abs(Math.floor(x * 4) * 7 + Math.floor(height * 6) * 3 + Math.floor(z * 4) * 5) % 3;
		color.set(shades[pick]).multiplyScalar(0.94 + random() * 0.12);
		for (let c = 0; c < 3; c++) color.toArray(colors, (t + c) * 3);
	}
	geometry.setAttribute('color', new BufferAttribute(colors, 3));
	return geometry;
}

function addForest(ground: Group): void {
	const random = seeded(2027);
	const count = 170;
	const crowns = new InstancedMesh(
		new ConeGeometry(0.062, 0.2, 6),
		new MeshStandardMaterial({ flatShading: true, roughness: 1 }),
		count
	);
	const trunks = new InstancedMesh(
		new CylinderGeometry(0.009, 0.012, 0.07, 5),
		new MeshStandardMaterial({ color: '#4a3526', roughness: 1 }),
		count
	);
	const place = new Object3D();
	const color = new Color();
	for (let i = 0; i < count; i++) {
		const [x, y, z] = surfacePoint(Math.sqrt(random()) * 0.9, random() * Math.PI * 2, 0);
		const size = 0.55 + random() * 0.85;
		place.scale.setScalar(size);
		place.rotation.y = random() * Math.PI;
		place.position.set(x, y + 0.03 * size, z);
		place.updateMatrix();
		trunks.setMatrixAt(i, place.matrix);
		place.position.y = y + 0.15 * size;
		place.updateMatrix();
		crowns.setMatrixAt(i, place.matrix);
		crowns.setColorAt(i, color.set(['#3f5a34', '#54703c', '#6d8045'][Math.floor(random() * 3)]));
	}
	ground.add(crowns, trunks);
}

/** Kerikil yang terlepas di dua celah saat lapisan terbelah. */
function buildDebris() {
	const random = seeded(61);
	const mesh = new InstancedMesh(
		new IcosahedronGeometry(0.035, 0),
		new MeshStandardMaterial({ flatShading: true, roughness: 1 }),
		130
	);
	mesh.frustumCulled = false;
	const color = new Color();
	const pebbles = Array.from({ length: mesh.count }, (_, i) => {
		const gap = i % 2;
		const [x, , z] = surfacePoint(
			0.72 + random() * 0.42,
			random() * Math.PI * 2,
			LAYERS[gap].bottom
		);
		const shades = gap ? PALETTE.ember : PALETTE.soil;
		mesh.setColorAt(i, color.set(shades[Math.floor(random() * 3)]));
		return { gap, x, z, level: random(), size: 0.35 + random() * 1.1, phase: random() * 6.28 };
	});
	const place = new Object3D();

	return {
		mesh,
		move(offsets: number[], elapsed: number) {
			mesh.visible = offsets[0] > 0.01;
			if (!mesh.visible) return;
			pebbles.forEach(({ gap, x, z, level, size, phase }, i) => {
				const open = offsets[gap] - offsets[gap + 1];
				const spread = 1 + open * 0.25 * level;
				const middle = -LAYERS[gap].bottom + offsets[gap + 1] + open * (0.1 + 0.8 * level);
				place.position.set(
					x * spread,
					middle + Math.sin(elapsed * 0.9 + phase) * 0.03 * open,
					z * spread
				);
				place.rotation.set(phase + elapsed * 0.25, phase * 2 + elapsed * 0.18, 0);
				place.scale.setScalar(size * Math.min(open * 2, 1));
				place.updateMatrix();
				mesh.setMatrixAt(i, place.matrix);
			});
			mesh.instanceMatrix.needsUpdate = true;
		}
	};
}

function buildRoots(): InstancedMesh {
	const random = seeded(7);
	const shards = new InstancedMesh(
		new IcosahedronGeometry(0.05, 0),
		new MeshStandardMaterial({ color: '#6b5d4f', flatShading: true, roughness: 1 }),
		26
	);
	const place = new Object3D();
	for (let i = 0; i < shards.count; i++) {
		const angle = random() * Math.PI * 2;
		const radius = 0.5 + random() * 1.1;
		place.position.set(Math.cos(angle) * radius, -1.7 - random() * 1.1, Math.sin(angle) * radius);
		place.rotation.set(random() * 3, random() * 3, random() * 3);
		place.scale.set(0.4 + random(), 0.4 + random() * 1.4, 0.4 + random());
		place.updateMatrix();
		shards.setMatrixAt(i, place.matrix);
	}
	return shards;
}

export function buildIsland() {
	const group = new Group();
	const layers = LAYERS.map((_, index) => {
		const layer = new Group();
		layer.add(
			new Mesh(
				layerGeometry(index),
				new MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })
			)
		);
		group.add(layer);
		return layer;
	});
	addForest(layers[0]);
	layers[2].add(buildRoots());
	const debris = buildDebris();
	group.add(debris.mesh);

	// Cahaya panas hanya terlihat saat kerak dan mantel terpisah.
	const glow = new PointLight('#ff7a2e', 0, 3, 1.6);
	group.add(glow);

	// Tepi tiap lapisan di tengah ketebalannya, untuk menempelkan label.
	const rims = LAYERS.map(({ top, bottom }) => {
		const depth = (top + bottom) / 2;
		return Array.from({ length: 48 }, (_, i) => {
			const [x, , z] = surfacePoint(1, (i / 48) * Math.PI * 2, depth);
			return { x, z, y: -depth };
		});
	});
	let offsets = [0, 0, 0];

	return {
		group,
		open(progress: number, elapsed: number) {
			offsets = layerOffsets(progress);
			layers.forEach((layer, i) => (layer.position.y = offsets[i]));
			debris.move(offsets, elapsed);
			const gap = offsets[1] - offsets[2];
			glow.position.y = -1.2 - gap / 2;
			glow.intensity = gap * 2.5;
		},
		/** Titik paling kanan tiap lapisan pada putaran saat ini. */
		edges(): { x: number; y: number }[] {
			const cos = Math.cos(group.rotation.y);
			const sin = Math.sin(group.rotation.y);
			return rims.map((rim, i) => ({
				x: Math.max(...rim.map(({ x, z }) => x * cos + z * sin)),
				y: rim[0].y + offsets[i] + group.position.y
			}));
		}
	};
}
