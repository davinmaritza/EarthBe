/** Hitungan judul yang larut menjadi butiran dan gerak masuk. Tidak bergantung pada DOM. */

/** Arah larut dalam derajat CSS: dari kanan atas, sisi batu, ke kiri bawah. */
export const FRONT_ANGLE = 250;
/** Bagian jalur yang sedang lepas pada satu saat. */
const WIDTH = 0.55;

const clamp01 = (x: number) => Math.min(Math.max(x, 0), 1);

/** Letak batas larut pada kemajuan `progress`, dalam satuan urutan. */
export const frontAt = (progress: number) => progress * (1 + WIDTH);

/** Seberapa jauh butiran sudah lepas: 0 masih menjadi huruf, 1 sudah hilang. */
export function crumble(order: number, progress: number): number {
	return clamp01((frontAt(progress) - order) / WIDTH);
}

/** Urutan lepas sebuah titik, dihitung sama dengan `linear-gradient` bersudut `FRONT_ANGLE`. */
export function frontOrder(x: number, y: number, width: number, height: number): number {
	const angle = (FRONT_ANGLE * Math.PI) / 180;
	const [dx, dy] = [Math.sin(angle), -Math.cos(angle)];
	const length = width * Math.abs(dx) + height * Math.abs(dy);
	return ((x - width / 2) * dx + (y - height / 2) * dy) / length + 0.5;
}

/** Cepat di awal lalu melambat sampai berhenti di 1. */
export function settle(x: number): number {
	return 1 - (1 - clamp01(x)) ** 4;
}
