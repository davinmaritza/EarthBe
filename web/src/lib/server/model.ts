/** Ringkasan model untuk halaman metode, dibaca saat situs dibangun. */
import metadata from '../../../../models/metadata.json';

export interface ReliabilityBin {
	from: number;
	to: number;
	count: number;
	forecast: number;
	observed: number;
}

function horizon(key: '7' | '30') {
	const { test } = metadata.horizons[key];
	return {
		skill: test.brier_skill,
		skillLow: test.brier_skill_95[0],
		skillHigh: test.brier_skill_95[1],
		ratio: test.forecast_to_observed,
		positiveRate: test.positive_rate,
		reliability: test.reliability as ReliabilityBin[]
	};
}

const years = ([from, to]: string[]) => `${from.slice(0, 4)}–${to.slice(0, 4)}`;

export const modelSummary = () => ({
	version: metadata.version,
	trainedAt: metadata.trained_at,
	events: metadata.catalog.events,
	catalogEnd: metadata.catalog.end,
	trainYears: years([metadata.split.train[0], metadata.split.validation[1]]),
	testYears: years(metadata.split.test),
	horizons: { 7: horizon('7'), 30: horizon('30') }
});

export type ModelSummary = ReturnType<typeof modelSummary>;
