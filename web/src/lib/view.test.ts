import { describe, expect, it } from 'vitest';
import { readView, viewQuery } from './view';

describe('pilihan peta di alamat', () => {
	it('sel dan rentang kembali utuh dari alamatnya', () => {
		for (const view of [
			{ cellId: 'r05c12', horizon: 7 },
			{ cellId: null, horizon: 7 },
			{ cellId: 'r18c47', horizon: 30 }
		] as const) {
			expect(readView(viewQuery(view))).toEqual(view);
		}
	});

	it('pilihan bawaan tidak mengotori alamat', () => {
		expect(viewQuery({ cellId: null, horizon: 30 })).toBe('');
	});

	it.each(['?cell=r99c99', '?cell=<b>', '?days=8', '?days=', ''])('%s diabaikan', (search) => {
		expect(readView(search)).toEqual({ cellId: null, horizon: 30 });
	});
});
