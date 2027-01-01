import { expect, it } from 'vitest';
import { ApiError, createApi } from './api';

const reply = (status: number, body: unknown) => async () =>
	new Response(JSON.stringify(body), { status });

it('mengembalikan isi respons', async () => {
	const urls: string[] = [];
	const api = createApi('http://api.test', async (url) => {
		urls.push(String(url));
		return new Response('{"horizon_days":7}');
	});
	expect((await api.forecast(7)).horizon_days).toBe(7);
	expect(urls).toEqual(['http://api.test/api/v1/forecast?horizon=7']);
});

it('W-4: jawaban 503, bukan JSON, dan jaringan mati menjadi ApiError', async () => {
	const broken = [
		reply(503, { detail: 'Peluang belum pernah dihitung.' }),
		async () => new Response('<html>'),
		async () => {
			throw new TypeError('fetch failed');
		}
	];
	for (const fetcher of broken) {
		await expect(createApi('http://api.test', fetcher).forecast(7)).rejects.toBeInstanceOf(ApiError);
	}
});
