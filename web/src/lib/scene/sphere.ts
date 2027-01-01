/** Hitungan bola. Kutub utara di sumbu y, bujur 0 di sumbu z. */
export type Point = [x: number, y: number, z: number];

export const RAD = Math.PI / 180;

export function pointOn(lat: number, lon: number, radius: number): Point {
	const flat = Math.cos(lat * RAD) * radius;
	return [flat * Math.sin(lon * RAD), Math.sin(lat * RAD) * radius, flat * Math.cos(lon * RAD)];
}

export function latLonOf([x, y, z]: Point): { lat: number; lon: number } {
	return { lat: Math.atan2(y, Math.hypot(x, z)) / RAD, lon: Math.atan2(x, z) / RAD };
}

/** Memutar titik supaya `lat`, `lon` menghadap sumbu z. Sama dengan Rx(lat) · Ry(−lon). */
export function spin([x, y, z]: Point, lat: number, lon: number): Point {
	const [cosLon, sinLon] = [Math.cos(lon * RAD), Math.sin(lon * RAD)];
	const [cosLat, sinLat] = [Math.cos(lat * RAD), Math.sin(lat * RAD)];
	const side = x * cosLon - z * sinLon;
	const front = x * sinLon + z * cosLon;
	return [side, y * cosLat - front * sinLat, y * sinLat + front * cosLat];
}
