/**
 * Satu kanvas untuk seluruh cerita. Waktu cerita: 0 pembuka, 1 terbelah, 2 patahan,
 * 3 globe utuh, 4 globe data. Modul ini tidak bergantung pada Svelte.
 */
import {
	AmbientLight,
	DirectionalLight,
	HemisphereLight,
	InstancedMesh,
	Mesh,
	PerspectiveCamera,
	Raycaster,
	Scene,
	Sphere,
	SRGBColorSpace,
	Vector2,
	Vector3,
	WebGLRenderer,
	type Material
} from 'three';
import type { QuakeEvent } from '#lib/api.js';
import { cellAt } from '#lib/grid.js';
import { buildFault } from './fault';
import { RADIUS, buildGlobe } from './globe';
import { buildIsland } from './island';
import { settle } from './dissolve';
import { sweep } from './motion';
import { buildShards } from './shards';
import { RAD, latLonOf, pointOn, spin } from './sphere';

export interface Anchor {
	x: number;
	y: number;
}

export interface World {
	setProgress(time: number): void;
	setClasses(classes: number[]): void;
	setEvents(events: QuakeEvent[]): void;
	highlight(cellId: string | null, eventId: string | null): void;
	/** Mendekat ke satu titik di ruang yang tidak tertutup panel. */
	focus(lat: number, lon: number): void;
	/** Menggeser globe hanya bila titik itu tertutup panel. */
	reveal(lat: number, lon: number): void;
	turn(lat: number, lon: number): void;
	zoom(factor: number): void;
	reset(): void;
	/** Memilih sel yang tepat di tengah pandangan. */
	pickCenter(): void;
	dispose(): void;
}

interface Options {
	canvas: HTMLCanvasElement;
	reducedMotion: boolean;
	/** Posisi tepi tiap lapisan di layar, dalam piksel CSS. */
	onAnchors(anchors: Anchor[]): void;
	onPick(cellId: string): void;
	onStats?(fps: number, triangles: number): void;
}

const FOV = 32;
const HOME = { lat: -2.5, lon: 118 };
/** Lebar panel daftar gempa di layar lebar, dalam piksel. Sama dengan CSS `.explore`. */
const LIST_WIDTH = 352;
/** Ruang yang ditutupi panel sel di kanan, termasuk tepinya. */
const PANEL_WIDTH = 400;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (value: number, low: number, high: number) => Math.min(Math.max(value, low), high);

/** Melempar galat bila WebGL tidak tersedia. Halaman tetap terbaca tanpa kanvas. */
export function createWorld({ canvas, reducedMotion, onAnchors, onPick, onStats }: Options): World {
	const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
	renderer.outputColorSpace = SRGBColorSpace;
	const maxPixelRatio = matchMedia('(pointer: coarse)').matches ? 1.5 : 2;
	renderer.setPixelRatio(Math.min(window.devicePixelRatio, maxPixelRatio));

	const scene = new Scene();
	const camera = new PerspectiveCamera(FOV, 1, 0.1, 60);
	const sun = new DirectionalLight('#fff1d6', 3.1);
	sun.position.set(-3, 4.5, 3.5);
	const rim = new DirectionalLight('#9fc0c9', 0.9);
	rim.position.set(4, 0.5, -3);
	const sky = new HemisphereLight('#fbf3e2', '#6a4a38', 1.25);
	scene.add(sun, rim, sky, new AmbientLight('#fff', 0.25));

	const island = buildIsland();
	const fault = buildFault();
	const shards = buildShards(RADIUS * 1.008);
	const globe = buildGlobe();
	scene.add(island.group, fault.group, shards.mesh, globe.group);

	const anchorPoint = new Vector3();
	let time = 0;
	let shown = 0;
	const view = { ...HOME, zoom: 1 };
	const goal = { ...view };
	let width = 1;
	let height = 1;
	let frame = 0;
	let visible = true;
	let dirty = true;
	let previous = 0;
	let elapsed = 0;
	/** Arah penunjuk tetikus, -1 sampai 1. Batu menoleh sedikit mengikutinya. */
	const lean = { x: 0, y: 0, goalX: 0, goalY: 0 };
	/** Gerak masuk hanya dipakai bila halaman dibuka di pembuka. */
	let arrived = reducedMotion ? 1 : 0;
	let statFrames = 0;
	let statStart = 0;

	function resize(): void {
		width = canvas.clientWidth || 1;
		height = canvas.clientHeight || 1;
		renderer.setSize(width, height, false);
		camera.aspect = width / height;
		dirty = true;
		if (reducedMotion) draw();
	}

	/** Bagian layar yang kosong untuk objek, dan letak tengahnya. */
	function region(data: number) {
		if (width <= 800) return { w: width, h: height * 0.55, x: 0, y: -height * 0.225 };
		return {
			w: mix(width * 0.66, width - LIST_WIDTH, data),
			h: height,
			x: mix(width * 0.17, LIST_WIDTH / 2, data),
			y: 0
		};
	}

	/** Jarak kamera di layar peta, supaya lebar Indonesia muat pada `zoom` 1. */
	function mapDistance(zoom: number): number {
		const space = region(1);
		const fit = Math.max((0.74 * height) / space.w, (0.5 * height) / space.h);
		return RADIUS * 0.913 + fit / Math.tan((FOV / 2) * RAD) / zoom;
	}

	function placeCamera(t: number): void {
		const data = sweep(3.1, 3.95, t);
		const space = region(data);
		// Pada layar tegak kamera mundur supaya objek tetap muat.
		const story = Math.max(8.2 * (height / space.h), (6.7 * height) / space.w);
		const opened = sweep(0.2, 0.95, t) * (1 - sweep(1.2, 1.7, t));
		const globeView = sweep(2.35, 2.9, t);
		const distance = mix(story * (1 + (width > 800 ? 0.17 : 0.34) * opened), mapDistance(view.zoom), data);
		const aside = width > 800 ? 0.35 * opened : 0;

		camera.position.set(aside, mix(0.85, 0, globeView), distance);
		camera.lookAt(aside, mix(-0.95, 0, globeView), 0);
		camera.setViewOffset(width, height, -space.x, -space.y, width, height);
		camera.updateMatrixWorld();

		// Benda keluar dan masuk sejauh tinggi layar.
		const travel = story * 0.64;
		island.group.visible = t < 1.85;
		// Saat masuk, tiga lapisan yang terpisah naik dan menyatu.
		const entry = settle(arrived);
		island.open(Math.max(opened ? sweep(0.2, 0.95, t) : 0, 0.6 * (1 - entry)), elapsed);
		island.group.rotation.y = -0.5 + elapsed * 0.05 + sweep(0, 1.2, t) * 0.9 - 0.9 * (1 - entry) + lean.x * 0.14;
		island.group.rotation.x = lean.y * 0.05 * (1 - opened);
		// Melayang pelan: periode 6 detik, beberapa piksel saja.
		const float = Math.sin((elapsed * Math.PI) / 3) * 0.015;
		island.group.position.y = float + sweep(1.2, 1.85, t) * travel - 0.8 * (1 - entry);

		const gone = sweep(2.38, 2.6, t);
		fault.group.visible = t > 1.2 && gone < 1;
		fault.group.position.y = -0.3 - (1 - sweep(1.25, 1.85, t)) * travel + float;
		fault.group.rotation.set(0.12 + lean.y * 0.04, -0.42 + 0.14 * (t - 2) + lean.x * 0.1, 0);
		fault.group.scale.setScalar(Math.max(1 - gone, 0.001));
		fault.move(sweep(1.6, 1.9, t), sweep(1.92, 2, t));
	}

	function draw(): void {
		const t = shown;
		placeCamera(t);

		shards.move(clamp((t - 2.38) / 0.5, 0, 1), 1 - sweep(2.86, 3.0, t));
		const grown = sweep(2.5, 2.84, t);
		globe.group.visible = grown > 0;
		globe.group.scale.setScalar(Math.max(grown, 0.001));
		globe.data.visible = t > 3.4;
		const arrival = 1 - sweep(2.5, 3.0, t);
		globe.group.rotation.set(view.lat * RAD, (arrival * 130 - view.lon) * RAD, 0);
		shards.mesh.rotation.y = (arrival - 1) * 0.3;

		renderer.render(scene, camera);

		if (t > 1.9) return;
		onAnchors(
			island.edges().map(({ x, y }) => {
				anchorPoint.set(x, y, 0).project(camera);
				return { x: ((anchorPoint.x + 1) / 2) * width, y: ((1 - anchorPoint.y) / 2) * height };
			})
		);
	}

	function tick(now: number): void {
		frame = requestAnimationFrame(tick);
		const delta = previous ? Math.min((now - previous) / 1000, 0.1) : 0;
		previous = now;

		const moving =
			Math.abs(time - shown) > 1e-4 ||
			Math.abs(goal.lat - view.lat) + Math.abs(goal.lon - view.lon) > 1e-3 ||
			Math.abs(goal.zoom - view.zoom) > 1e-3;
		// Globe yang diam tidak perlu digambar ulang, kecuali saat mengukur.
		if (moving || dirty || shown < 2.4 || onStats) {
			elapsed += delta;
			arrived = time > 0.3 ? 1 : Math.min(arrived + delta / 1.8, 1);
			const follow = 1 - Math.exp(-delta * 4);
			lean.x += (lean.goalX - lean.x) * follow;
			lean.y += (lean.goalY - lean.y) * follow;
			shown += (time - shown) * (1 - Math.exp(-delta * 9));
			if (Math.abs(time - shown) < 1e-4) shown = time;
			const ease = 1 - Math.exp(-delta * 8);
			view.lat += (goal.lat - view.lat) * ease;
			view.lon += (goal.lon - view.lon) * ease;
			view.zoom += (goal.zoom - view.zoom) * ease;
			dirty = false;
			draw();
		}

		if (!onStats) return;
		statStart ||= now;
		if (++statFrames && now - statStart >= 1000) {
			onStats((statFrames * 1000) / (now - statStart), renderer.info.render.triangles);
			statFrames = 0;
			statStart = now;
		}
	}

	function updateLoop(): void {
		const shouldRun = !reducedMotion && visible && !document.hidden;
		if (shouldRun && !frame) {
			previous = statStart = statFrames = 0;
			dirty = true;
			frame = requestAnimationFrame(tick);
		} else if (!shouldRun && frame) {
			cancelAnimationFrame(frame);
			frame = 0;
		}
	}

	/** Menggambar lagi setelah data atau pandangan berubah. */
	function refresh(): void {
		dirty = true;
		if (!reducedMotion) return;
		Object.assign(view, goal);
		draw();
	}

	function aim(lat: number, lon: number, zoom = goal.zoom): void {
		goal.lat = clamp(lat, -65, 65);
		goal.lon = clamp(lon, HOME.lon - 90, HOME.lon + 90);
		goal.zoom = clamp(zoom, 0.6, 6);
		refresh();
	}

	function degreesPerPixel(distance = camera.position.z): number {
		const surface = (distance - RADIUS) * Math.tan((FOV / 2) * RAD) * 2;
		return surface / height / RADIUS / RAD;
	}
	/** Selisih bujur supaya titik tampil di tengah ruang di kiri panel. */
	const panelOffset = (zoom: number) =>
		width > 800 ? (PANEL_WIDTH / 2) * degreesPerPixel(mapDistance(zoom)) : 0;

	const raycaster = new Raycaster();
	const sphere = new Sphere(new Vector3(), RADIUS);
	function pick(x: number, y: number): void {
		raycaster.setFromCamera(new Vector2((x / width) * 2 - 1, 1 - (y / height) * 2), camera);
		const hit = raycaster.ray.intersectSphere(sphere, new Vector3());
		if (!hit) return;
		const { lat, lon } = latLonOf(unspin([hit.x, hit.y, hit.z]));
		const cell = cellAt(lat, lon);
		if (cell) onPick(cell);
	}
	/** Kebalikan dari putaran globe: Ry(lon) · Rx(−lat). */
	function unspin(point: [number, number, number]) {
		return spin(spin(point, -view.lat, 0), 0, -view.lon);
	}

	function onLean(event: PointerEvent): void {
		if (event.pointerType !== 'mouse') return;
		lean.goalX = (event.clientX / innerWidth) * 2 - 1;
		lean.goalY = (event.clientY / innerHeight) * 2 - 1;
	}
	if (!reducedMotion) addEventListener('pointermove', onLean, { passive: true });

	const interactive = () => time > 3.7;
	const pointers = new Map<number, { x: number; y: number }>();
	let dragged = 0;

	function onDown(event: PointerEvent): void {
		if (!interactive() || event.button !== 0) return;
		if (pointers.size === 0) dragged = 0;
		pointers.set(event.pointerId, { x: event.offsetX, y: event.offsetY });
		canvas.setPointerCapture(event.pointerId);
	}
	function spread(): number {
		const [a, b] = [...pointers.values()];
		return b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
	}
	function onMove(event: PointerEvent): void {
		const from = pointers.get(event.pointerId);
		if (!from) return;
		const before = spread();
		const to = { x: event.offsetX, y: event.offsetY };
		pointers.set(event.pointerId, to);
		dragged += Math.hypot(to.x - from.x, to.y - from.y);
		if (dragged < 6) return;
		// Sejauh jari bergerak, sejauh itu pula permukaan globe bergeser.
		const degrees = degreesPerPixel() / pointers.size;
		aim(
			goal.lat + (to.y - from.y) * degrees,
			goal.lon - (to.x - from.x) * degrees,
			before ? (goal.zoom * spread()) / before : goal.zoom
		);
	}
	function onUp(event: PointerEvent): void {
		if (!pointers.delete(event.pointerId)) return;
		if (event.type === 'pointerup' && dragged < 6 && !pointers.size) {
			pick(event.offsetX, event.offsetY);
		}
	}
	function onWheel(event: WheelEvent): void {
		if (!interactive() || !event.ctrlKey) return;
		event.preventDefault();
		aim(goal.lat, goal.lon, goal.zoom * Math.exp(-event.deltaY * 0.003));
	}
	canvas.addEventListener('pointerdown', onDown);
	canvas.addEventListener('pointermove', onMove);
	canvas.addEventListener('pointerup', onUp);
	canvas.addEventListener('pointercancel', onUp);
	canvas.addEventListener('wheel', onWheel, { passive: false });

	const resizeObserver = new ResizeObserver(resize);
	resizeObserver.observe(canvas);
	const visibility = new IntersectionObserver(([entry]) => {
		visible = entry.isIntersecting;
		updateLoop();
	});
	visibility.observe(canvas);
	document.addEventListener('visibilitychange', updateLoop);
	resize();
	updateLoop();

	return {
		setProgress(value) {
			time = value;
			if (reducedMotion && shown !== Math.round(value)) {
				// Tanpa gerak: satu gambar diam per bagian.
				shown = Math.round(value);
				draw();
			}
		},
		setClasses(classes) {
			globe.setClasses(classes);
			refresh();
		},
		setEvents(events) {
			globe.setEvents(events);
			refresh();
		},
		highlight(cellId, eventId) {
			globe.highlight(cellId, eventId);
			refresh();
		},
		focus(lat, lon) {
			const zoom = Math.max(goal.zoom, 1.8);
			aim(lat, lon + panelOffset(zoom), zoom);
		},
		reveal(lat, lon) {
			anchorPoint.set(...spin(pointOn(lat, lon, RADIUS), view.lat, view.lon)).project(camera);
			if (width > 800 && ((anchorPoint.x + 1) / 2) * width > width - PANEL_WIDTH) {
				aim(goal.lat, lon + panelOffset(goal.zoom));
			}
		},
		turn: (lat, lon) => aim(goal.lat + lat / goal.zoom, goal.lon + lon / goal.zoom),
		zoom: (factor) => aim(goal.lat, goal.lon, goal.zoom * factor),
		reset: () => aim(HOME.lat, HOME.lon, 1),
		pickCenter() {
			const cell = cellAt(goal.lat, goal.lon);
			if (cell) onPick(cell);
		},
		dispose() {
			cancelAnimationFrame(frame);
			resizeObserver.disconnect();
			visibility.disconnect();
			document.removeEventListener('visibilitychange', updateLoop);
			removeEventListener('pointermove', onLean);
			canvas.removeEventListener('pointerdown', onDown);
			canvas.removeEventListener('pointermove', onMove);
			canvas.removeEventListener('pointerup', onUp);
			canvas.removeEventListener('pointercancel', onUp);
			canvas.removeEventListener('wheel', onWheel);
			scene.traverse((object) => {
				if (!(object instanceof Mesh)) return;
				if (object instanceof InstancedMesh) object.dispose();
				object.geometry.dispose();
				const material = object.material as Material & { map?: { dispose(): void } | null };
				material.map?.dispose();
				material.dispose();
			});
			renderer.dispose();
			// Tanpa ini peramban menahan konteks sampai kanvas dibuang pengumpul sampah.
			renderer.forceContextLoss();
		}
	};
}
