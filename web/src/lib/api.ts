export type Horizon = 7 | 30;
export type Source = 'model' | 'climatology';

interface Run {
	issued_at: string;
	valid_until: string;
	horizon_days: Horizon;
	source: Source;
	model_version: string;
	stale: boolean;
}

export interface Forecast extends Run {
	min_magnitude: number;
	cells: { id: string; lat: number; lon: number; probability: number; baseline: number }[];
}

export interface CellDetail {
	id: string;
	m45_last_30_days: number;
	m45_last_365_days: number;
	forecasts: (Run & { probability: number; baseline: number })[];
}

export interface QuakeEvent {
	id: string;
	source: 'usgs' | 'bmkg';
	time: string;
	lat: number;
	lon: number;
	depth_km: number | null;
	magnitude: number;
	place: string;
	status: string;
}

export interface Events {
	stale: boolean;
	events: QuakeEvent[];
}

export interface ModelCard {
	version: string;
	catalog: { m5_since_1976?: number };
	horizons: Record<Horizon, { test: { brier_skill: number; passes_gate: boolean } }>;
}

export class ApiError extends Error {}

export type Api = ReturnType<typeof createApi>;

export function createApi(
	base: string,
	fetcher: (url: string, init?: RequestInit) => Promise<Response> = (url, init) => fetch(url, init)
) {
	async function get<T>(path: string): Promise<T> {
		try {
			const response = await fetcher(`${base}/api/v1${path}`, {
				signal: AbortSignal.timeout(10_000)
			});
			if (!response.ok) throw new Error(`status ${response.status}`);
			return await response.json();
		} catch (cause) {
			throw new ApiError(`${path} gagal dimuat`, { cause });
		}
	}
	return {
		forecast: (horizon: Horizon) => get<Forecast>(`/forecast?horizon=${horizon}`),
		cell: (id: string) => get<CellDetail>(`/forecast/cells/${id}`),
		events: () => get<Events>('/events?limit=50'),
		model: () => get<ModelCard>('/model')
	};
}
