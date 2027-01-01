// Membuat src/lib/data/coast.json dari Natural Earth (domain publik) lewat world-atlas.
// Jalankan: node scripts/coast.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { feature } from 'topojson-client';

const require = createRequire(import.meta.url);
/** Sedikit lebih luas dari petak tajam di globe.ts supaya tepi potongan tidak terlihat. */
const REGION = { west: 86, east: 150, south: -20, north: 15 };

function rings(file) {
	const atlas = JSON.parse(readFileSync(require.resolve(`world-atlas/${file}`), 'utf8'));
	return feature(atlas, atlas.objects.land).features.flatMap(({ geometry }) =>
		geometry.type === 'Polygon' ? geometry.coordinates : geometry.coordinates.flat()
	);
}

/** Memotong poligon pada satu garis (Sutherland–Hodgman). */
function clip(ring, axis, limit, keepAbove) {
	const inside = (p) => (keepAbove ? p[axis] >= limit : p[axis] <= limit);
	return ring.flatMap((point, i) => {
		const before = ring.at(i - 1);
		const crossing = () => {
			const f = (limit - before[axis]) / (point[axis] - before[axis]);
			return before.map((value, k) => value + f * (point[k] - value));
		};
		if (inside(point)) return inside(before) ? [point] : [crossing(), point];
		return inside(before) ? [crossing()] : [];
	});
}

/**
 * Menyambung bujur yang melompat di 180° supaya tidak tergambar garis melintang.
 * Daratan yang melewati batas digambar di kedua sisi peta.
 */
function unwrap(ring) {
	let shift = 0;
	const joined = ring.map(([lon, lat], i) => {
		if (i && Math.abs(lon - ring[i - 1][0]) > 180) shift += lon < 0 ? 360 : -360;
		return [lon + shift, lat];
	});
	return [-360, 0, 360]
		.map((turn) => joined.map(([lon, lat]) => [lon + turn, lat]))
		.filter((copy) => copy.some(([lon]) => lon > -180 && lon < 180));
}

const compact = (ring, digits) => ring.flatMap((p) => p.map((v) => Number(v.toFixed(digits))));

const region = rings('land-50m.json')
	.flatMap(unwrap)
	.map((ring) => clip(ring, 0, REGION.west, true))
	.map((ring) => clip(ring, 0, REGION.east, false))
	.map((ring) => clip(ring, 1, REGION.south, true))
	.map((ring) => clip(ring, 1, REGION.north, false))
	.filter((ring) => ring.length > 2);

const coast = {
	world: rings('land-110m.json')
		.flatMap(unwrap)
		.map((ring) => compact(ring, 1)),
	region: region.map((ring) => compact(ring, 2))
};
mkdirSync('src/lib/data', { recursive: true });
writeFileSync('src/lib/data/coast.json', JSON.stringify(coast));
console.log(coast.world.length, 'dan', coast.region.length, 'daratan');
