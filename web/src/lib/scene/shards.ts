/** Pecahan batu yang terangkat dan menyusun permukaan globe. */
import {
	BufferAttribute,
	Color,
	IcosahedronGeometry,
	Mesh,
	MeshStandardMaterial,
	Vector3
} from 'three';
import { sweep } from './motion';
import { seeded } from './random';

export function buildShards(radius: number) {
	const geometry = new IcosahedronGeometry(radius, 7);
	const position = geometry.getAttribute('position') as BufferAttribute;
	const goal = new Float32Array(position.array);
	const faces = position.count / 3;
	const random = seeded(1976);
	const colors = new Float32Array(position.count * 3);
	const color = new Color();
	const pieces = Array.from({ length: faces }, (_, f) => {
		const center = new Vector3();
		for (let i = 0; i < 3; i++) {
			center.add(new Vector3().fromBufferAttribute(position, f * 3 + i));
		}
		center.divideScalar(3);
		color
			.set(['#8d8272', '#6a5a4b', '#a89d8b', '#5b463a', '#7f8f4a'][Math.floor(random() * 5)])
			.multiplyScalar(0.9 + random() * 0.2);
		for (let i = 0; i < 3; i++) color.toArray(colors, (f * 3 + i) * 3);
		return {
			center,
			start: new Vector3((random() - 0.5) * 3, -1.8 + random() * 1.5, (random() - 0.5) * 1.7),
			axis: new Vector3(random() - 0.5, random() - 0.5, random() - 0.5).normalize(),
			turn: 2 + random() * 4,
			// Bagian bawah tersusun lebih dulu.
			delay: 0.42 * (0.75 * ((center.y / radius + 1) / 2) + 0.25 * random())
		};
	});
	geometry.setAttribute('color', new BufferAttribute(colors, 3));
	const mesh = new Mesh(
		geometry,
		new MeshStandardMaterial({
			vertexColors: true,
			flatShading: true,
			roughness: 0.95,
			transparent: true
		})
	);
	mesh.frustumCulled = false;
	const corner = new Vector3();
	const middle = new Vector3();

	return {
		mesh,
		/** `progress` 0 berserakan, 1 menjadi bola. `opacity` untuk memudar ke peta. */
		move(progress: number, opacity: number) {
			mesh.visible = opacity > 0.001 && progress > 0;
			if (!mesh.visible) return;
			mesh.material.opacity = opacity;
			mesh.material.depthWrite = opacity > 0.99;
			pieces.forEach(({ center, start, axis, turn, delay }, f) => {
				const t = sweep(delay, delay + 0.58, progress);
				const size = Math.min(progress * 12, 1) * (0.55 + 0.45 * t);
				middle.lerpVectors(start, center, t);
				// Jalurnya melengkung ke luar supaya pecahan tidak menembus inti.
				middle.addScaledVector(center, 0.9 * Math.sin(Math.PI * t) * (1 - t));
				for (let i = f * 3; i < f * 3 + 3; i++) {
					corner
						.fromArray(goal, i * 3)
						.sub(center)
						.multiplyScalar(size)
						.applyAxisAngle(axis, turn * (1 - t))
						.add(middle);
					position.setXYZ(i, corner.x, corner.y, corner.z);
				}
			});
			position.needsUpdate = true;
		}
	};
}
