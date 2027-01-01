import { texts, type Locale } from './i18n';

const number = (value: number, digits: number, locale: Locale) =>
	new Intl.NumberFormat(locale, {
		minimumFractionDigits: digits,
		maximumFractionDigits: digits
	}).format(value);

export const whole = (value: number, locale: Locale) => number(value, 0, locale);
export const decimal = (value: number, locale: Locale) => number(value, 1, locale);

/** Peluang kecil tidak pernah ditulis "0%". */
export function percent(value: number, locale: Locale): string {
	const hundred = value * 100;
	if (hundred < 0.1) return `< ${number(0.1, 1, locale)}%`;
	return `${number(hundred, hundred < 9.95 ? 1 : 0, locale)}%`;
}

export function ratio(probability: number, baseline: number, locale: Locale): string {
	const times = probability / baseline;
	const t = texts[locale].format;
	return Math.abs(times - 1) < 0.05 ? t.sameAsAverage : t.timesAverage(decimal(times, locale));
}

export function age(ms: number, locale: Locale): string {
	const minutes = Math.floor(ms / 60_000);
	const t = texts[locale].format;
	if (minutes < 1) return t.now;
	if (minutes < 60) return t.minutes(minutes);
	if (minutes < 48 * 60) return t.hours(Math.floor(minutes / 60));
	return t.days(Math.floor(minutes / 1440));
}

/** Tanggal UTC, misalnya "1 Januari 2027". */
export const date = (iso: string, locale: Locale) =>
	new Intl.DateTimeFormat(locale === 'id' ? 'id' : 'en-GB', {
		timeZone: 'UTC',
		dateStyle: 'long'
	}).format(new Date(iso));

export function wib(iso: string, locale: Locale): string {
	const parts = new Intl.DateTimeFormat(locale === 'id' ? 'id' : 'en-GB', {
		timeZone: 'Asia/Jakarta',
		day: 'numeric',
		month: 'short',
		hour: '2-digit',
		minute: '2-digit',
		hourCycle: 'h23'
	}).formatToParts(new Date(iso));
	const get = (type: string) => parts.find((part) => part.type === type)?.value;
	const colon = locale === 'id' ? '.' : ':';
	return `${get('day')} ${get('month')} ${get('hour')}${colon}${get('minute')} WIB`;
}

const DIRECTIONS: Record<string, string> = {
	N: 'utara',
	NNE: 'utara-timur laut',
	NE: 'timur laut',
	ENE: 'timur-timur laut',
	E: 'timur',
	ESE: 'timur-tenggara',
	SE: 'tenggara',
	SSE: 'selatan-tenggara',
	S: 'selatan',
	SSW: 'selatan-barat daya',
	SW: 'barat daya',
	WSW: 'barat-barat daya',
	W: 'barat',
	WNW: 'barat-barat laut',
	NW: 'barat laut',
	NNW: 'utara-barat laut'
};

const SEAS: Record<string, string> = {
	'Banda Sea': 'Laut Banda',
	'Celebes Sea': 'Laut Sulawesi',
	'Ceram Sea': 'Laut Seram',
	'Flores Sea': 'Laut Flores',
	'Java Sea': 'Laut Jawa',
	'Molucca Sea': 'Laut Maluku',
	'Savu Sea': 'Laut Sawu',
	'Timor Sea': 'Laut Timor'
};

const COUNTRIES: Record<string, string> = {
	Philippines: 'Filipina',
	'Papua New Guinea': 'Papua Nugini'
};

/** Menerjemahkan lokasi USGS, misalnya "248 km ESE of Biak, Indonesia". */
export function placeName(place: string, locale: Locale): string {
	if (!place) return texts[locale].format.noPlace;
	if (locale === 'en') return place;
	if (place in SEAS) return SEAS[place];
	return place
		.replace(/^(\d+) km ([NESW]{1,3}) of /, (all, km, direction) =>
			direction in DIRECTIONS ? `${km} km ${DIRECTIONS[direction]} ` : all
		)
		.replace(/, Indonesia$/, '')
		.replace(/, ([^,]+)$/, (all, country) =>
			country in COUNTRIES ? `, ${COUNTRIES[country]}` : all
		);
}

export function depthClass(km: number | null, locale: Locale): string {
	const t = texts[locale].format;
	if (km === null) return t.unknownDepth;
	if (km < 70) return t.shallow;
	return km <= 300 ? t.intermediate : t.deep;
}
