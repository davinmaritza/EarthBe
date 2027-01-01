/** Globe data: peta dasar, 912 sel peluang, dan titik gempa. */
import {
	BackSide,
	BufferAttribute,
	BufferGeometry,
	CanvasTexture,
	Color,
	DoubleSide,
	Group,
	InstancedMesh,
	Mesh,
	MeshBasicMaterial,
	MeshStandardMaterial,
	Object3D,
	RingGeometry,
	ShaderMaterial,
	SphereGeometry,
	SRGBColorSpace,
	Vector3,
	type Texture
} from 'three';
import coast from '#lib/data/coast.json';
import type { QuakeEvent } from '#lib/api.js';
import { allCells, parseCell } from '#lib/grid.js';
import { SCALE_COLORS } from '#lib/scale.js';
import { RAD, pointOn } from './sphere';

export const RADIUS = 1.6;
const MAX_EVENTS = 50;
const OPACITY = [0.32, 0.72, 0.82, 0.88, 0.92];
/** Petak tajam di sekitar Indonesia. Di luar itu peta dunia yang lebih kasar sudah cukup. */
const REGION = { west: 88, east: 148, south: -18, north: 13 };
const WORLD = { west: -180, east: 180, south: -90, north: 90 };
type Bounds = typeof WORLD;

function drawMap(rings: number[][], { west, east, south, north }: Bounds, width: number): Texture {
	const canvas = document.createElement('canvas');
	canvas.width = width;
	canvas.height = Math.round((width * (north - south)) / (east - west));
	const ink = canvas.getContext('2d');
	if (!ink) throw new Error('kanvas 2D tidak tersedia');
	ink.fillStyle = '#22343a';
	ink.fillRect(0, 0, canvas.width, canvas.height);
	ink.beginPath();
	for (const ring of rings) {
		for (let i = 0; i < ring.length; i += 2) {
			const x = ((ring[i] - west) / (east - west)) * canvas.width;
			const y = ((north - ring[i + 1]) / (north - south)) * canvas.height;
			if (i === 0) ink.moveTo(x, y);
			else ink.lineTo(x, y);
		}
		ink.closePath();
	}
	ink.fillStyle = '#5d5344';
	ink.fill('evenodd');
	ink.strokeStyle = '#b8ae9e';
	ink.lineWidth = east - west > 180 ? 0.8 : 1.5;
	ink.stroke();
	const texture = new CanvasTexture(canvas);
	texture.colorSpace = SRGBColorSpace;
	texture.anisotropy = 4;
	return texture;
}

/** Potongan permukaan bola dengan peta yang diregangkan rata menurut lintang dan bujur. */
function patch({ west, east, south, north }: Bounds, step: number, radius: number): BufferGeometry {
	const cols = Math.round((east - west) / step);
	const rows = Math.round((north - south) / step);
	const positions: number[] = [];
	const uvs: number[] = [];
	const indices: number[] = [];
	for (let r = 0; r <= rows; r++) {
		for (let c = 0; c <= cols; c++) {
			const [u, v] = [c / cols, r / rows];
			positions.push(...pointOn(south + (north - south) * v, west + (east - west) * u, radius));
			uvs.push(u, v);
			if (r === rows || c === cols) continue;
			const i = r * (cols + 1) + c;
			indices.push(i, i + 1, i + cols + 2, i, i + cols + 2, i + cols + 1);
		}
	}
	const geometry = new BufferGeometry();
	geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
	geometry.setAttribute('uv', new BufferAttribute(new Float32Array(uvs), 2));
	geometry.setIndex(indices);
	geometry.computeVertexNormals();
	return geometry;
}

/** Enam titik untuk satu sel, disusutkan sedikit supaya grid terbaca. */
function square(south: number, west: number, inset: number, radius: number): number[] {
	const [s, n, w, e] = [south + inset, south + 1 - inset, west + inset, west + 1 - inset];
	const [a, b, c, d] = [[s, w], [s, e], [n, e], [n, w]].map(([lat, lon]) =>
		pointOn(lat, lon, radius)
	);
	return [a, b, c, a, c, d].flat();
}

function cellFrame(): Mesh<BufferGeometry, MeshBasicMaterial> {
	const geometry = new BufferGeometry();
	geometry.setAttribute('position', new BufferAttribute(new Float32Array(24 * 3), 3));
	const frame = new Mesh(geometry, new MeshBasicMaterial({ color: '#f4f1ea', side: DoubleSide, transparent: true }));
	frame.visible = false;
	frame.frustumCulled = false;
	return frame;
}

export function buildGlobe() {
	const group = new Group();
	const surface = new Group();
	const data = new Group();
	group.add(surface, data);

	const map = (rings: number[][], bounds: Bounds, step: number, radius: number) =>
		new Mesh(
			patch(bounds, step, radius),
			new MeshStandardMaterial({ map: drawMap(rings, bounds, 2048), roughness: 1 })
		);
	surface.add(map(coast.world, WORLD, 2, RADIUS), map(coast.region, REGION, 1, RADIUS * 1.0015));

	// Tepi tipis supaya bola terpisah dari latar gelap.
	const halo = new Mesh(
		new SphereGeometry(RADIUS * 1.035, 64, 48),
		new ShaderMaterial({
			side: BackSide,
			transparent: true,
			depthWrite: false,
			vertexShader: `varying float edge;
				void main() {
					vec4 eye = modelViewMatrix * vec4(position, 1.0);
					edge = -dot(normalize(normalMatrix * normal), normalize(-eye.xyz));
					gl_Position = projectionMatrix * eye;
				}`,
			fragmentShader: `varying float edge;
				void main() { gl_FragColor = vec4(0.72, 0.68, 0.62, smoothstep(0.0, 0.27, edge) * 0.35); }`
		})
	);
	surface.add(halo);

	const cells = allCells();
	const cellGeometry = new BufferGeometry();
	cellGeometry.setAttribute(
		'position',
		new BufferAttribute(
			new Float32Array(cells.flatMap((c) => square(c.south, c.west, 0.04, RADIUS * 1.003))),
			3
		)
	);
	const cellColors = new BufferAttribute(new Float32Array(cells.length * 6 * 4), 4);
	cellGeometry.setAttribute('color', cellColors);
	const cellMesh = new Mesh(
		cellGeometry,
		new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false })
	);
	const frame = cellFrame();

	const quakes = new InstancedMesh(
		new RingGeometry(0.62, 1, 32),
		new MeshBasicMaterial({ color: '#f4f1ea', transparent: true, depthWrite: false }),
		MAX_EVENTS
	);
	quakes.count = 0;
	quakes.frustumCulled = false;
	cellMesh.renderOrder = 1;
	quakes.renderOrder = 2;
	frame.renderOrder = 3;
	data.add(cellMesh, frame, quakes);

	let events: QuakeEvent[] = [];
	let chosenEvent: string | null = null;
	const place = new Object3D();
	const outward = new Vector3();

	function layoutEvents(): void {
		quakes.count = Math.min(events.length, MAX_EVENTS);
		for (let i = 0; i < quakes.count; i++) {
			const { id, lat, lon, magnitude } = events[i];
			const degrees = Math.max(0.28, 0.28 + 0.32 * (magnitude - 4.5));
			place.position.set(...pointOn(lat, lon, RADIUS * 1.006));
			place.lookAt(outward.copy(place.position).multiplyScalar(2));
			place.scale.setScalar(RADIUS * degrees * RAD * (id === chosenEvent ? 1.25 : 1));
			place.updateMatrix();
			quakes.setMatrixAt(i, place.matrix);
			quakes.setColorAt(i, new Color(id === chosenEvent ? '#f0803c' : '#f4f1ea'));
		}
		quakes.instanceMatrix.needsUpdate = true;
		if (quakes.instanceColor) quakes.instanceColor.needsUpdate = true;
	}

	return {
		group,
		surface,
		data,
		/** Kelas peluang 0 sampai 4 per sel, berurutan seperti `allCells`. */
		setClasses(classes: number[]) {
			const colors = SCALE_COLORS.map((hex) => new Color(hex));
			classes.forEach((level, cell) => {
				const { r, g, b } = colors[level];
				for (let i = cell * 6; i < cell * 6 + 6; i++) {
					cellColors.setXYZW(i, r, g, b, OPACITY[level]);
				}
			});
			cellColors.needsUpdate = true;
		},
		setEvents(next: QuakeEvent[]) {
			events = next;
			layoutEvents();
		},
		highlight(cellId: string | null, eventId: string | null) {
			const cell = cellId && parseCell(cellId);
			frame.visible = Boolean(cell);
			if (cell) {
				const radius = RADIUS * 1.0045;
				const { south: s, west: w } = cell;
				const rim = 0.1;
				const bar = (s0: number, s1: number, w0: number, w1: number) => {
					const [a, b, c, d] = [[s0, w0], [s0, w1], [s1, w1], [s1, w0]].map(([lat, lon]) =>
						pointOn(lat, lon, radius)
					);
					return [a, b, c, a, c, d].flat();
				};
				const position = frame.geometry.getAttribute('position') as BufferAttribute;
				position.copyArray([
					...bar(s, s + rim, w, w + 1),
					...bar(s + 1 - rim, s + 1, w, w + 1),
					...bar(s, s + 1, w, w + rim),
					...bar(s, s + 1, w + 1 - rim, w + 1)
				]);
				position.needsUpdate = true;
			}
			chosenEvent = eventId;
			layoutEvents();
		}
	};
}
