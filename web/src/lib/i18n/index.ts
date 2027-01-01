import { en } from './en';
import { id, type Texts } from './id';

export type Locale = 'id' | 'en';
export type Page = 'home' | 'map' | 'method';

export const texts: Record<Locale, Texts> = { id, en };

export const paths = {
	id: { home: '/', map: '/peta', method: '/metode' },
	en: { home: '/en', map: '/en/map', method: '/en/method' }
} as const satisfies Record<Locale, Record<Page, string>>;

export const localeOf = (pathname: string): Locale => (/^\/en(\/|$)/.test(pathname) ? 'en' : 'id');
