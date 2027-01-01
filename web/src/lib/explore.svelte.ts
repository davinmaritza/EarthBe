import type { Api, CellDetail, Events, Forecast, Horizon, ModelCard } from './api';
import { texts, type Locale } from './i18n';
import { DEFAULT_HORIZON } from './view';

const FORECAST_STALE = 3 * 60 * 60 * 1000;
const EVENTS_STALE = 15 * 60 * 1000;

/** Data dan pilihan di layar peta. Pembaruan yang gagal tidak menghapus data lama. */
export class ExploreState {
	horizon = $state<Horizon>(DEFAULT_HORIZON);
	forecasts = $state.raw<Record<Horizon, Forecast> | null>(null);
	events = $state.raw<Events | null>(null);
	model = $state.raw<ModelCard | null>(null);
	forecastFailed = $state(false);
	eventsFailed = $state(false);
	loading = $state(false);

	/** Benar bila adegan 3D tidak bisa dijalankan. */
	globeFailed = $state(false);
	flatChosen = $state(false);
	listChosen = $state<'quakes' | 'cells' | null>(null);

	cellId = $state<string | null>(null);
	eventId = $state<string | null>(null);
	/** Nama kota yang dicari pengunjung, supaya panel menyebut kota itu. */
	place = $state<string | null>(null);
	detail = $state.raw<CellDetail | null>(null);
	detailFailed = $state(false);
	/** Kalimat untuk pembaca layar saat ada gempa baru. */
	announcement = $state('');
	now = $state(0);

	#api: Api;
	#clock: () => number;
	#eventsAt = 0;

	readonly locale: Locale;

	constructor(api: Api, clock: () => number = Date.now, locale: Locale = 'id') {
		this.locale = locale;
		this.#api = api;
		this.#clock = clock;
		this.now = clock();
	}

	get forecast(): Forecast | null {
		return this.forecasts?.[this.horizon] ?? null;
	}
	get cell() {
		return this.forecast?.cells.find((cell) => cell.id === this.cellId) ?? null;
	}
	get forecastAge(): number {
		return this.forecast ? this.now - Date.parse(this.forecast.issued_at) : 0;
	}
	get forecastStale(): boolean {
		return Boolean(this.forecast?.stale) || this.forecastAge > FORECAST_STALE;
	}
	get eventsStale(): boolean {
		return Boolean(this.events && (this.events.stale || this.now - this.#eventsAt > EVENTS_STALE));
	}

	get flat(): boolean {
		return this.globeFailed || this.flatChosen;
	}
	/** Tanpa globe, tabel menjadi jalan utama ke semua angka. */
	get list(): 'quakes' | 'cells' {
		return this.listChosen ?? (this.globeFailed ? 'cells' : 'quakes');
	}

	tick(): void {
		this.now = this.#clock();
	}

	async load(): Promise<void> {
		this.loading = true;
		await Promise.all([this.#loadForecasts(), this.#loadEvents(), this.#loadModel()]);
		this.loading = false;
		this.tick();
	}

	/** Detail sel dimuat terpisah karena peluangnya sudah ada di peta. */
	async select(
		cellId: string | null,
		eventId: string | null = null,
		place: string | null = null
	): Promise<void> {
		this.cellId = cellId;
		this.eventId = eventId;
		this.place = place;
		this.detail = null;
		this.detailFailed = false;
		if (!cellId) return;
		try {
			const detail = await this.#api.cell(cellId);
			if (this.cellId === cellId) this.detail = detail;
		} catch {
			if (this.cellId === cellId) this.detailFailed = true;
		}
	}

	async #loadForecasts(): Promise<void> {
		try {
			const [week, month] = await Promise.all([this.#api.forecast(7), this.#api.forecast(30)]);
			this.forecasts = { 7: week, 30: month };
			this.forecastFailed = false;
		} catch {
			this.forecastFailed = true;
		}
	}

	async #loadEvents(): Promise<void> {
		try {
			const next = await this.#api.events();
			const known = new Set(this.events?.events.map((event) => event.id));
			const added = this.events ? next.events.filter((event) => !known.has(event.id)).length : 0;
			if (added) this.announcement = texts[this.locale].explore.added(added);
			this.events = next;
			this.#eventsAt = this.#clock();
			this.eventsFailed = false;
		} catch {
			this.eventsFailed = true;
		}
	}

	async #loadModel(): Promise<void> {
		if (this.model) return;
		// Hanya pelengkap teks. Tanpa ini halaman tetap utuh.
		this.model = await this.#api.model().catch(() => null);
	}
}
