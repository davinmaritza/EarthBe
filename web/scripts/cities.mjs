/**
 * Mengambil kota dan kabupaten di Indonesia dari Wikidata (CC0) ke `src/lib/data/cities.json`.
 *
 * Titik kabupaten memakai ibu kotanya. Bila Wikidata tidak punya titik ibu kota, dipakai
 * titik wilayahnya tanpa menyebut ibu kota. Kasus meragukan yang belum diputuskan di sini
 * menghentikan skrip, supaya kota tidak diam-diam pindah sel.
 */
import { writeFileSync } from 'node:fs';

const FAR_KM = 60;

/** Ibu kota yang berlaku, untuk kabupaten dengan beberapa calon atau titik wilayah yang jauh. */
const SEATS = {
	'Maluku Tengah': 'Masohi',
	'Batang Hari': 'Muara Bulian',
	Siak: 'Siak Sri Indrapura',
	'Musi Banyuasin': 'Sekayu',
	Mesuji: 'Wiralaga Mulya',
	Bandung: 'Soreang',
	Cirebon: 'Sumber',
	Pekalongan: 'Kajen',
	Magelang: 'Mungkid',
	Semarang: 'Ungaran',
	Tegal: 'Slawi',
	Blitar: 'Kanigoro',
	Kediri: 'Ngasem',
	Malang: 'Kepanjen',
	Mojokerto: 'Mojosari',
	Pasuruan: 'Bangil',
	Probolinggo: 'Kraksaan',
	'Kulon Progo': 'Wates',
	'Lombok Barat': 'Gerung',
	'Tana Toraja': 'Makale',
	'Bolaang Mongondow Selatan': 'Molibagu',
	'Seram Bagian Timur': 'Bula',
	Sorong: 'Aimas',
	Bekasi: 'Cikarang Pusat',
	Tasikmalaya: 'Singaparna',
	'Pulau Taliabu': 'Bobong',
	'Mamuju Tengah': 'Tobadak',
	'Tapanuli Selatan': 'Sipirok',
	'Lima Puluh Kota': 'Sarilamak',
	'Tulang Bawang Barat': 'Panaragan Jaya',
	Badung: 'Mangupura',
	Sambas: 'Sambas',
	Sumbawa: 'Sumbawa Besar',
	'Sabu Raijua': 'Menia',
	'Halmahera Timur': 'Maba',
	'Kepulauan Selayar': 'Benteng',
	'Konawe Selatan': 'Andoolo',
	'Kepulauan Sangihe': 'Tahuna',
	'Raja Ampat': 'Waisai',
	Jayapura: 'Sentani',
	Merauke: 'Merauke',
	Sarmi: 'Sarmi',
	Waropen: 'Botawa',
	'Aceh Tengah': 'Takengon',
	'Aceh Barat Daya': 'Blangpidie',
	'Bengkulu Tengah': 'Karang Tinggi',
	'Ogan Komering Ulu Timur': 'Martapura',
	'Muara Enim': 'Muara Enim',
	'Ogan Komering Ilir': 'Kayu Agung',
	'Timor Tengah Selatan': 'Soe',
	Ketapang: 'Ketapang',
	Sintang: 'Sintang',
	'Pulang Pisau': 'Pulang Pisau',
	Seruyan: 'Kuala Pembuang',
	Malinau: 'Malinau',
	Nunukan: 'Nunukan',
	Gorontalo: 'Limboto',
	Puncak: 'Ilaga',
	'Murung Raya': 'Puruk Cahu',
	'Kutai Timur': 'Sangatta'
};

/** Nama yang belum ada di Wikidata dalam bahasa Indonesia atau Inggris. */
const MISSING_LABELS = { Q10365: 'Ciamis', Q422577: 'Ciamis' };

/** Titik ibu kotanya keliru di Wikidata, jadi dipakai titik wilayah. */
const USE_AREA = ['Kutai Kartanegara', 'Padang Lawas Utara'];

/** Titik wilayahnya keliru dan titik ibu kotanya tidak ada. Ditulis tangan. */
const FIXED = {
	'Kubu Raya': ['Sungai Raya', -0.08, 109.37],
	'Kayong Utara': ['Sukadana', -1.25, 109.95],
	'Minahasa Selatan': ['Amurang', 1.19, 124.57],
	'Kepulauan Sula': ['Sanana', -2.06, 125.97]
};

const query = `SELECT ?a ?aLabel ?kind ?pLabel ?c ?cap ?capLabel ?cc WHERE {
  VALUES ?kind { wd:Q3199141 wd:Q3191695 }
  ?a wdt:P31 ?kind ; wdt:P131 ?p .
  FILTER NOT EXISTS { ?a wdt:P576 ?gone }
  OPTIONAL { ?a wdt:P625 ?c }
  OPTIONAL {
    ?a p:P36 ?s . ?s ps:P36 ?cap .
    FILTER NOT EXISTS { ?s pq:P582 ?until }
    OPTIONAL { ?cap wdt:P625 ?cc }
  }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "id,en". }
}`;

const response = await fetch(
	`https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(query)}`,
	{ headers: { 'user-agent': 'city-list-script/1.0' }, signal: AbortSignal.timeout(60_000) }
);
if (!response.ok) throw new Error(`Wikidata menjawab ${response.status}`);
const { results } = await response.json();

const point = (value) => {
	const match = /^Point\((\S+) (\S+)\)$/.exec(value ?? '');
	return match ? [Number(match[2]), Number(match[1])] : null;
};
const RAD = Math.PI / 180;
function distance([lat1, lon1], [lat2, lon2]) {
	const h =
		Math.sin(((lat2 - lat1) * RAD) / 2) ** 2 +
		Math.cos(lat1 * RAD) * Math.cos(lat2 * RAD) * Math.sin(((lon2 - lon1) * RAD) / 2) ** 2;
	return 12742 * Math.asin(Math.sqrt(h));
}
const clean = (name) => name.replace(/^(Kota|Kabupaten) /, '').replace(/ \(.*\)$/, '');

const areas = new Map();
for (const row of results.bindings) {
	const get = (key) => row[key]?.value;
	const name = MISSING_LABELS[get('a').split('/').pop()] ?? clean(get('aLabel'));
	if (/^Q\d+$/.test(name)) throw new Error(`Tanpa nama: ${name}`);
	const province = get('pLabel')
		.replace(/^Yogyakarta$/, 'DI Yogyakarta')
		// Ngawi tercatat langsung di bawah negara.
		.replace(/^Indonesia$/, 'Jawa Timur');
	const area = areas.get(get('a')) ?? {
		name,
		province,
		city: get('kind').endsWith('Q3199141'),
		center: point(get('c')),
		seats: new Map()
	};
	if (get('capLabel')) {
		// Satu ibu kota bisa tercatat dua kali, salah satunya tanpa titik.
		const seat = MISSING_LABELS[get('cap').split('/').pop()] ?? clean(get('capLabel'));
		area.seats.set(seat, point(get('cc')) ?? area.seats.get(seat) ?? null);
	}
	areas.set(get('a'), area);
}

const doubts = [];
const list = [];
for (const { name, province, city, center, seats } of areas.values()) {
	// Kabupaten lama yang sudah dimekarkan, tanpa titik dan tanpa ibu kota.
	if (name === 'Yapen Waropen') continue;
	let seat = '';
	let at = center;
	if (!city && FIXED[name]) {
		at = FIXED[name].slice(1);
		seat = FIXED[name][0];
	} else if (!city && !USE_AREA.includes(name)) {
		const usable = [...seats].filter(([, point]) => point);
		const chosen = SEATS[name]
			? usable.find(([candidate]) => candidate === SEATS[name])
			: usable.length === 1 && usable[0];
		const far = chosen && center && distance(chosen[1], center) > FAR_KM;
		if (SEATS[name] ? !chosen : usable.length > 1 || far) doubts.push(name);
		if (chosen) [seat, at] = chosen;
	}
	if (!at) doubts.push(`${name}: tanpa titik`);
	else list.push([name, city ? 1 : 0, seat, province, ...at.map((value) => Number(value.toFixed(2)))]);
}

// Jakarta berstatus provinsi, jadi tidak ikut di kueri.
list.push(['Jakarta', 1, '', 'DKI Jakarta', -6.2, 106.82]);

if (doubts.length) throw new Error(`Perlu diputuskan: ${doubts.join(', ')}`);

list.sort((a, b) => a[0].localeCompare(b[0], 'id') || b[1] - a[1]);
const file = new URL('../src/lib/data/cities.json', import.meta.url);
writeFileSync(file, `[\n${list.map((row) => `\t${JSON.stringify(row)}`).join(',\n')}\n]\n`);
console.log(`${list.length} wilayah, ${list.filter((row) => row[1]).length} kota`);
