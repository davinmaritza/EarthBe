import type { Texts } from './id';

const ago = (n: number, unit: string) => `${n} ${unit}${n === 1 ? '' : 's'} ago`;

export const en: Texts = {
	home: {
		title: 'EarthBe: earthquake probability in Indonesia',
		description:
			'The probability of magnitude 5 and larger earthquakes in Indonesia, calculated from the catalog since 1976.'
	},
	map: {
		title: 'Earthquake probability map: EarthBe',
		description:
			'The probability of M5+ earthquakes by area over 7 and 30 days, with recent earthquakes from USGS.',
		heading: 'Earthquake probability map of Indonesia'
	},

	nav: {
		label: 'Main',
		jump: 'Skip to map',
		map: 'Map',
		method: 'Method',
		other: 'ID',
		otherLabel: 'ID, versi bahasa Indonesia'
	},

	story: {
		opening: 'Beneath us, the earth is never still.',
		lead: 'Earthquake probability in Indonesia, calculated from data since 1976.',
		split: 'We only ever stand on the top layer.',
		splitBody:
			'Under the soil lies a rocky crust, then the hot mantle. The crust is broken into plates that move a few centimeters a year. This picture is not to scale.',
		notes: [
			{ title: 'Soil and forest', detail: 'the top few meters' },
			{ title: 'Continental crust', detail: 'down to about 35 km' },
			{ title: 'Upper mantle', detail: 'hot rock, mostly solid' }
		],
		fault: 'An earthquake is stuck rock finally letting go.',
		faultBody:
			'The plates keep pushing, but friction holds both sides of the fault in place. The rock around it bends little by little. When friction gives way, the two sides slip within seconds. Watch the pale layer break.',
		merge: (count) =>
			`${count ?? 'Thousands of'} strong earthquakes recorded in this region since 1976.`,
		mergeBody:
			'That counts earthquakes of magnitude 5 and up in the USGS catalog. Nobody can know when the next one comes. What can be calculated is how likely one is in each place.',
		data: 'Probability map and recent earthquakes',
		method: 'A probability, not a prophecy.',
		methodBody:
			'Indonesia is divided into 912 boxes, each one degree wide. For every box, the model estimates the probability of at least one M5+ earthquake within 7 and 30 days. It works from earthquake patterns since 1976 and recent activity.',
		methodScore: (week, month) =>
			`On data from 2019–2026, the model is only ${week}% (7 days) and ${month}% (30 days) better than the long-term average, measured by Brier score.`,
		methodLimit: 'High probabilities tend to be too high. A low probability does not mean zero.',
		methodLink: 'Read how it works and the full scores',
		ready: 'What you can prepare today.',
		readyList: [
			'Fasten tall cupboards and shelves to the wall.',
			'Agree on an open place where your family will meet.',
			'When you feel shaking: drop, take cover under a sturdy table, and hold on.',
			'On the coast, move to high ground right after strong or long shaking. Do not wait for a warning.'
		],
		official: 'Official warnings and information come only from'
	},

	error: {
		missing: 'This page does not exist.',
		missingBody: 'The address may be mistyped or may have changed.',
		broken: 'This page could not be loaded.',
		brokenBody: 'Reload the page, or open one of the pages below.',
		home: 'Go to the home page',
		map: 'Open the map'
	},

	footer: 'Earthquake data: USGS. Coastlines: Natural Earth.',

	sources: { model: 'AI model', climatology: 'Long-term statistics' },

	explore: {
		globe:
			'Earthquake probability globe. Arrow keys rotate, plus and minus zoom, Enter selects the cell in the center.',
		flat: '2D earthquake probability map. All its numbers are in the cell table.',
		lists: 'List contents',
		quakesTab: 'Earthquakes',
		cellsTab: 'All cells',
		quakes: 'Recent earthquakes',
		quakesHint: 'M4.5 and up, from the USGS catalog. Times are in WIB (UTC+7).',
		noQuakes: 'No M4.5+ earthquakes in the past year.',
		loadingQuakes: 'Loading earthquakes…',
		noList: 'The earthquake list is not available yet.',
		needsScript: 'This map needs JavaScript.',
		cells: 'Probability for all cells',
		cellsHint: (horizon) =>
			`At least one M5+ earthquake within ${horizon} days. Select a column heading to sort.`,
		place: 'Area',
		chance: 'Probability',
		times: 'Times average',
		partlyFailed: 'The data update could not be loaded. You are seeing the last data.',
		failed: 'Earthquake data could not be loaded.',
		official: 'Official information is at',
		retry: 'Try again',
		loading: 'Loading…',
		forecastStale: (age) => `Probabilities were calculated ${age} and have not been updated.`,
		eventsStale: 'The earthquake list may be more than 15 minutes behind.',
		horizon: 'M5+ probability within',
		days: (horizon) => `${horizon} days`,
		legend: (horizon) => `Meaning of cell colors for ${horizon} days`,
		issued: (age) => `Calculated ${age}`,
		loadingForecast: 'Loading probabilities…',
		view: 'Map view',
		zoomOut: 'Zoom out',
		zoomIn: 'Zoom in',
		reset: 'Reset',
		toFlat: '2D map',
		toGlobe: 'Globe',
		added: (count) => `${count} new ${count === 1 ? 'earthquake' : 'earthquakes'} in the list.`
	},

	search: {
		label: 'Find a city or regency',
		example: 'For example, Bogor',
		loading: 'Loading the city list…',
		none: 'No place found. Check the spelling.',
		failed: 'The city list could not be loaded. Type again to retry.'
	},

	panel: {
		wider: (place) => `This number covers a box about 110 km wide, not only ${place}.`,
		close: 'Close cell details',
		chance: (horizon) => `probability of at least one M5+ earthquake within ${horizon} days`,
		forecastFailed: 'The probability could not be loaded.',
		last30: 'M4.5+ in the last 30 days',
		last365: 'M4.5+ in the last 365 days',
		loadingCounts: 'Loading earthquake counts…',
		countsFailed: 'The earthquake counts could not be loaded.',
		source: 'Source of the number',
		caution: 'This is a probability, not a warning. Follow official information from'
	},

	format: {
		sameAsAverage: 'About the same as the long-term average in this cell',
		timesAverage: (times) => `${times} times the long-term average in this cell`,
		now: 'just now',
		minutes: (n) => ago(n, 'minute'),
		hours: (n) => ago(n, 'hour'),
		days: (n) => ago(n, 'day'),
		noPlace: 'Location not given',
		unknownDepth: 'depth unknown',
		shallow: 'shallow',
		intermediate: 'intermediate',
		deep: 'deep',
		south: 'S',
		north: 'N',
		east: 'E',
		near: (place) => `Near ${place}`,
		from: (km, place) => `${km} km from ${place}`,
		sea: (km, place) => `At sea, ${km} km from ${place}`
	},

	method: {
		title: 'Method: EarthBe',
		description: 'The data, method, scores, and limits behind the earthquake probabilities in EarthBe.',
		heading: 'How these probabilities are calculated',
		lead: 'No method can name the time, place, and size of the next large earthquake. EarthBe calculates something else: how likely one is within a given period.',

		scope: 'What is calculated',
		scopeBody:
			'The region between 12° S–7° N and 94–142° E is divided into 912 cells of one degree, about 110 km on each side. For each cell, EarthBe calculates the probability of at least one M5+ earthquake within 7 and 30 days of the calculation.',
		scopeNot:
			'EarthBe does not calculate shaking, damage, or tsunamis, and it does not send early warnings.',

		data: 'Data',
		dataBody: (events, end) =>
			`All earthquakes come from the USGS catalog: M5+ since 1976 and M4.5+ since 1989. The training catalog holds ${events} earthquakes up to ${end}.`,
		dataLimit:
			'The catalog is revised continuously. Earthquakes below M4.5 are left out because they are recorded unevenly.',

		steps: 'How it works',
		stepList: [
			{
				title: 'Long-term average',
				body: 'M5+ earthquakes since 1976 are smoothed into the surrounding cells. This gives each cell a typical rate, called the climatology.'
			},
			{
				title: 'Recent activity',
				body: 'For each cell and its neighbors, EarthBe takes the number of M4.5+ earthquakes in 7, 30, 90, and 365 days, the largest magnitude, the energy, the depth, and the time since the last M5+.'
			},
			{
				title: 'Probability',
				body: 'A LightGBM model combines those 15 numbers into a probability. The 7-day and 30-day periods are trained separately.'
			}
		],
		sourcesBody:
			'A label on the map shows where a number comes from. “AI model” means the model above. “Long-term statistics” means the long-term average alone, which is used for as long as the model has not proven better.',

		score: 'Scores',
		scoreBody: (train, test) =>
			`The model was trained on data from ${train}, then scored on data from ${test} that was not used in training. The reference is the long-term average.`,
		scoreTable: 'Scores on the test data',
		measure: 'Measure',
		skill: 'Brier score improvement over the average',
		range: '95% uncertainty range',
		to: (low, high) => `${low} to ${high}`,
		ratio: 'Forecast count compared with observed',
		scoreVerdict:
			'The improvement is measurable but small. Most of the information still comes from the long-term average.',

		reliability: 'Do the probabilities match reality?',
		reliabilityBody:
			'Each dot groups similar forecasts. A dot on the line means the probability matched reality. A dot below the line means the probability was too high.',
		chart: (horizon) => `Forecast and observed for ${horizon} days`,
		forecastAxis: 'Forecast probability',
		observedAxis: 'Actually observed',
		count: 'Number of forecasts',
		perfect: 'matches reality',
		showTable: 'View as a table',

		accuracy: 'Why there is no accuracy figure',
		accuracyBody: (share) =>
			`Over 7 days, ${share}% of cells have no M5+ earthquake. Guessing “no earthquake” everywhere would look ${share}% accurate and be useless. That is why the probabilities themselves are scored.`,

		limits: 'Limits',
		limitList: [
			'A low probability does not mean zero. Damaging earthquakes can strike in dark cells.',
			'One cell covers a large area, so its number does not apply to a single city or house.',
			'The results have not been compared with aftershock models such as ETAS.',
			'Probabilities change after a large earthquake, but only show it at the next calculation.'
		],
		highLimit: (from, forecast, observed) =>
			`High probabilities tend to be overstated. For 30-day forecasts above ${from}, the average was ${forecast} while ${observed} was observed.`,
		version: (version, date) => `Model version ${version}, trained ${date}.`,
		official: 'For official warnings and information, follow'
	}
};
