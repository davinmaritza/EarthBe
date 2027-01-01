import type { Horizon } from '#lib/api.js';

/** Teks Indonesia, sekaligus bentuk yang wajib dipenuhi bahasa lain. */
export const id = {
	home: {
		title: 'EarthBe: peluang gempa di Indonesia',
		description:
			'Peluang gempa magnitudo 5 ke atas di Indonesia, dihitung dari katalog gempa sejak 1976.'
	},
	map: {
		title: 'Peta peluang gempa: EarthBe',
		description: 'Peluang gempa M5+ per wilayah untuk 7 dan 30 hari, serta gempa terbaru dari USGS.',
		heading: 'Peta peluang gempa di Indonesia'
	},

	nav: {
		label: 'Utama',
		jump: 'Lompat ke peta',
		map: 'Peta',
		method: 'Metode',
		other: 'EN',
		otherLabel: 'EN, English version'
	},

	story: {
		opening: 'Di bawah kita, bumi tidak pernah diam.',
		lead: 'Peluang gempa di Indonesia, dihitung dari data sejak 1976.',
		split: 'Yang kita pijak hanya lapisan paling atas.',
		splitBody:
			'Di bawah tanah ada kerak batu, lalu mantel yang panas. Kerak terpecah menjadi lempeng yang bergerak beberapa sentimeter per tahun. Gambar ini tidak berskala.',
		notes: [
			{ title: 'Tanah dan hutan', detail: 'beberapa meter teratas' },
			{ title: 'Kerak benua', detail: 'sampai sekitar 35 km' },
			{ title: 'Mantel atas', detail: 'batu panas, sebagian besar padat' }
		],
		fault: 'Gempa terjadi saat batu yang tertahan akhirnya lepas.',
		faultBody:
			'Lempeng terus mendorong, tetapi gesekan menahan kedua sisi patahan. Batuan di sekitarnya melengkung sedikit demi sedikit. Ketika gesekan kalah, kedua sisi bergeser dalam hitungan detik. Perhatikan lapisan terang yang terputus.',
		merge: (count: string | null) =>
			`${count ?? 'Ribuan'} gempa kuat tercatat di wilayah ini sejak 1976.`,
		mergeBody:
			'Itu hitungan gempa magnitudo 5 ke atas di katalog USGS. Waktu gempa berikutnya tidak bisa diketahui. Yang bisa dihitung adalah seberapa besar peluangnya di tiap tempat.',
		data: 'Peta peluang dan gempa terbaru',
		method: 'Peluang, bukan ramalan.',
		methodBody:
			'Wilayah Indonesia dibagi menjadi 912 kotak berukuran satu derajat. Untuk tiap kotak, model memperkirakan peluang terjadinya minimal satu gempa M5+ dalam 7 dan 30 hari. Bahannya pola gempa sejak 1976 dan kegiatan gempa belakangan ini.',
		methodScore: (week: string, month: string) =>
			`Pada data 2019–2026, perkiraan model hanya ${week}% (7 hari) dan ${month}% (30 hari) lebih baik daripada rata-rata jangka panjang, diukur dengan Brier score.`,
		methodLimit:
			'Peluang yang besar cenderung terlalu tinggi. Peluang rendah bukan berarti nol.',
		methodLink: 'Baca cara kerja dan skor lengkapnya',
		ready: 'Yang bisa disiapkan hari ini.',
		readyList: [
			'Ikat lemari dan rak tinggi ke dinding.',
			'Sepakati titik kumpul keluarga di tempat terbuka.',
			'Saat guncangan terasa: merunduk, berlindung di bawah meja yang kuat, dan berpegangan.',
			'Di pantai, segera ke tempat tinggi setelah guncangan kuat atau lama. Jangan menunggu peringatan.'
		],
		official: 'Peringatan dan informasi resmi hanya dari'
	},

	error: {
		missing: 'Halaman ini tidak ada.',
		missingBody: 'Alamatnya mungkin salah ketik atau sudah berubah.',
		broken: 'Halaman ini gagal dimuat.',
		brokenBody: 'Muat ulang halaman ini, atau buka salah satu halaman berikut.',
		home: 'Ke beranda',
		map: 'Buka peta'
	},

	footer: 'Data gempa: USGS. Garis pantai: Natural Earth.',

	sources: { model: 'Model AI', climatology: 'Statistik jangka panjang' },

	explore: {
		globe:
			'Globe peluang gempa. Tombol panah memutar, plus dan minus memperbesar, Enter memilih sel di tengah.',
		flat: 'Peta 2D peluang gempa. Semua angkanya ada di tabel sel.',
		lists: 'Isi daftar',
		quakesTab: 'Gempa',
		cellsTab: 'Semua sel',
		quakes: 'Gempa terbaru',
		quakesHint: 'M4,5 ke atas, dari katalog USGS. Waktu dalam WIB.',
		noQuakes: 'Belum ada gempa M4,5+ dalam setahun terakhir.',
		loadingQuakes: 'Memuat gempa…',
		noList: 'Daftar gempa belum tersedia.',
		needsScript: 'Peta ini membutuhkan JavaScript.',
		cells: 'Peluang semua sel',
		cellsHint: (horizon: Horizon) =>
			`Minimal satu gempa M5+ dalam ${horizon} hari. Pilih judul kolom untuk mengurutkan.`,
		place: 'Wilayah',
		chance: 'Peluang',
		times: 'Kali rata-rata',
		partlyFailed: 'Pembaruan data tidak bisa dimuat. Yang tampil adalah data terakhir.',
		failed: 'Data gempa tidak bisa dimuat.',
		official: 'Informasi resmi ada di',
		retry: 'Coba lagi',
		loading: 'Memuat…',
		forecastStale: (age: string) => `Peluang dihitung ${age} dan belum diperbarui.`,
		eventsStale: 'Daftar gempa mungkin terlambat lebih dari 15 menit.',
		horizon: 'Peluang gempa M5+ dalam',
		days: (horizon: Horizon) => `${horizon} hari`,
		legend: (horizon: Horizon) => `Arti warna sel untuk ${horizon} hari`,
		issued: (age: string) => `Dihitung ${age}`,
		loadingForecast: 'Memuat peluang…',
		view: 'Tampilan peta',
		zoomOut: 'Perkecil',
		zoomIn: 'Perbesar',
		reset: 'Ulang',
		toFlat: 'Peta 2D',
		toGlobe: 'Globe',
		added: (count: number) => `${count} gempa baru di daftar.`
	},

	search: {
		label: 'Cari kota atau kabupaten',
		example: 'Misalnya Bogor',
		loading: 'Memuat daftar kota…',
		none: 'Tidak ditemukan. Periksa ejaannya.',
		failed: 'Daftar kota tidak bisa dimuat. Ketik lagi untuk mencoba.'
	},

	panel: {
		wider: (place: string) =>
			`Angka ini berlaku untuk kotak sekitar 110 km, bukan hanya ${place}.`,
		close: 'Tutup detail sel',
		chance: (horizon: Horizon) => `peluang minimal satu gempa M5+ dalam ${horizon} hari`,
		forecastFailed: 'Peluang tidak bisa dimuat.',
		last30: 'M4,5+ dalam 30 hari terakhir',
		last365: 'M4,5+ dalam 365 hari terakhir',
		loadingCounts: 'Memuat jumlah gempa…',
		countsFailed: 'Jumlah gempa tidak bisa dimuat.',
		source: 'Sumber angka',
		caution: 'Ini peluang, bukan peringatan. Ikuti informasi resmi'
	},

	format: {
		sameAsAverage: 'Hampir sama dengan rata-rata jangka panjang di sel ini',
		timesAverage: (times: string) => `${times} kali rata-rata jangka panjang di sel ini`,
		now: 'baru saja',
		minutes: (n: number) => `${n} menit lalu`,
		hours: (n: number) => `${n} jam lalu`,
		days: (n: number) => `${n} hari lalu`,
		noPlace: 'Lokasi tidak disebutkan',
		unknownDepth: 'kedalaman tidak diketahui',
		shallow: 'dangkal',
		intermediate: 'menengah',
		deep: 'dalam',
		south: 'LS',
		north: 'LU',
		east: 'BT',
		near: (place: string) => `Sekitar ${place}`,
		from: (km: string, place: string) => `${km} km dari ${place}`,
		sea: (km: string, place: string) => `Laut, ${km} km dari ${place}`
	},

	method: {
		title: 'Metode: EarthBe',
		description: 'Data, cara kerja, skor, dan keterbatasan peluang gempa di EarthBe.',
		heading: 'Cara peluang ini dihitung',
		lead: 'Tidak ada metode yang bisa menyebut waktu, tempat, dan kekuatan gempa besar berikutnya. EarthBe menghitung hal lain: seberapa besar peluangnya dalam rentang waktu tertentu.',

		scope: 'Yang dihitung',
		scopeBody:
			'Wilayah antara 12° LS–7° LU dan 94–142° BT dibagi menjadi 912 sel berukuran satu derajat, sekitar 110 km tiap sisi. Untuk tiap sel, EarthBe menghitung peluang terjadinya minimal satu gempa M5+ dalam 7 dan 30 hari sejak waktu hitung.',
		scopeNot:
			'EarthBe tidak menghitung kekuatan guncangan, kerusakan, atau tsunami, dan tidak mengirim peringatan dini.',

		data: 'Data',
		dataBody: (events: string, end: string) =>
			`Semua gempa berasal dari katalog USGS: M5+ sejak 1976 dan M4,5+ sejak 1989. Katalog latih berisi ${events} gempa sampai ${end}.`,
		dataLimit:
			'Katalog terus direvisi. Gempa di bawah M4,5 tidak dipakai karena pencatatannya tidak merata.',

		steps: 'Cara kerja',
		stepList: [
			{
				title: 'Rata-rata jangka panjang',
				body: 'Gempa M5+ sejak 1976 dihaluskan ke sel sekitarnya. Hasilnya laju khas tiap sel, disebut klimatologi.'
			},
			{
				title: 'Kegiatan belakangan ini',
				body: 'Untuk tiap sel dan tetangganya dihitung jumlah gempa M4,5+ dalam 7, 30, 90, dan 365 hari, magnitudo terbesar, energi, kedalaman, dan jarak waktu dari M5+ terakhir.'
			},
			{
				title: 'Peluang',
				body: 'Model LightGBM menggabungkan 15 angka itu menjadi peluang. Rentang 7 dan 30 hari dilatih terpisah.'
			}
		],
		sourcesBody:
			'Label di peta menunjukkan asal angka. “Model AI” berarti hasil model di atas. “Statistik jangka panjang” berarti rata-rata jangka panjang saja, yang dipakai selama model belum terbukti lebih baik.',

		score: 'Skor',
		scoreBody: (train: string, test: string) =>
			`Model dilatih dengan data ${train}, lalu dinilai pada data ${test} yang tidak dipakai saat latihan. Pembandingnya rata-rata jangka panjang.`,
		scoreTable: 'Skor pada data uji',
		measure: 'Ukuran',
		skill: 'Perbaikan Brier score terhadap rata-rata',
		range: 'Rentang ketidakpastian 95%',
		to: (low: string, high: string) => `${low} sampai ${high}`,
		ratio: 'Jumlah perkiraan dibanding kejadian',
		scoreVerdict:
			'Perbaikannya terukur tetapi kecil. Sebagian besar informasi masih datang dari rata-rata jangka panjang.',

		reliability: 'Apakah peluangnya sesuai kenyataan?',
		reliabilityBody:
			'Setiap titik mengelompokkan perkiraan yang mirip. Titik di garis berarti peluang sesuai dengan kenyataan. Titik di bawah garis berarti peluangnya terlalu tinggi.',
		chart: (horizon: Horizon) => `Perkiraan dan kenyataan untuk ${horizon} hari`,
		forecastAxis: 'Peluang yang diperkirakan',
		observedAxis: 'Yang benar-benar terjadi',
		count: 'Jumlah perkiraan',
		perfect: 'sesuai kenyataan',
		showTable: 'Lihat sebagai tabel',

		accuracy: 'Mengapa tidak ada angka akurasi',
		accuracyBody: (share: string) =>
			`Dalam 7 hari, ${share}% sel tidak mengalami gempa M5+. Tebakan “tidak ada gempa” untuk semua sel akan tampak ${share}% akurat, padahal tidak berguna. Karena itu yang dinilai adalah ketepatan peluangnya.`,

		limits: 'Keterbatasan',
		limitList: [
			'Peluang rendah bukan berarti nol. Gempa merusak bisa terjadi di sel berwarna gelap.',
			'Satu sel mencakup wilayah luas, jadi angkanya tidak berlaku untuk satu kota atau rumah.',
			'Hasilnya belum dibandingkan dengan model gempa susulan seperti ETAS.',
			'Peluang berubah setelah gempa besar, tetapi baru terlihat pada perhitungan berikutnya.'
		],
		highLimit: (from: string, forecast: string, observed: string) =>
			`Peluang tinggi cenderung berlebihan. Pada perkiraan 30 hari di atas ${from}, rata-ratanya ${forecast} sementara yang terjadi ${observed}.`,
		version: (version: string, date: string) => `Model versi ${version}, dilatih ${date}.`,
		official: 'Untuk peringatan dan informasi resmi, ikuti'
	}
};

export type Texts = typeof id;
