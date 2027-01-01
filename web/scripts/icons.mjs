/** Membuat ikon tab dan aplikasi di `static/` dari master di `docs/brand/`. */
import { chromium } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';

const brand = (name) =>
	readFileSync(new URL(`../../docs/brand/earthbe-symbol-${name}.svg`, import.meta.url), 'utf8');
const out = (name) => new URL(`../static/${name}`, import.meta.url);

const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage();

/** Lambang di atas ubin. `fill` adalah bagian ubin yang diisi lambang. */
async function tile(svg, size, { fill, background, radius = 0 }) {
	await page.setViewportSize({ width: size, height: size });
	const art = Math.round(size * fill);
	const src = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
	await page.setContent(
		`<body style="margin:0;background:none"><div style="display:grid;place-items:center;width:${size}px;height:${size}px;border-radius:${radius * 100}%;background:${background}"><img src="${src}" width="${art}" height="${art}"></div>`
	);
	await page.locator('img').evaluate((img) => img.decode());
	return page.screenshot({ omitBackground: true });
}

const night = { background: '#211d18' };
const icons = {
	'apple-touch-icon.png': [180, { ...night, fill: 0.72 }],
	'icon-192.png': [192, { ...night, fill: 0.72, radius: 0.22 }],
	'icon-512.png': [512, { ...night, fill: 0.72, radius: 0.22 }],
	// Peluncur boleh memotong tepinya, jadi lambangnya lebih kecil.
	'icon-maskable.png': [512, { ...night, fill: 0.58 }]
};
for (const [name, [size, options]] of Object.entries(icons)) {
	writeFileSync(out(name), await tile(brand('reversed'), size, options));
}

// Berkas ICO untuk peramban yang tidak memakai ikon SVG. Ubin terang terbaca di tab gelap.
const sizes = [16, 32, 48];
const images = [];
for (const size of sizes) {
	images.push(await tile(brand('small'), size, { background: '#f4f1ea', fill: 1, radius: 0.12 }));
}
const header = Buffer.alloc(6 + 16 * sizes.length);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(sizes.length, 4);
let offset = header.length;
sizes.forEach((size, i) => {
	const entry = 6 + 16 * i;
	header.writeUInt8(size, entry);
	header.writeUInt8(size, entry + 1);
	header.writeUInt16LE(1, entry + 4);
	header.writeUInt16LE(32, entry + 6);
	header.writeUInt32LE(images[i].length, entry + 8);
	header.writeUInt32LE(offset, entry + 12);
	offset += images[i].length;
});
writeFileSync(out('favicon.ico'), Buffer.concat([header, ...images]));
await browser.close();
