import type { Horizon } from './api';
import { parseCell } from './grid';

/** Pilihan peta yang ikut tersimpan di alamat halaman. */
export interface View {
	cellId: string | null;
	horizon: Horizon;
}

export const DEFAULT_HORIZON: Horizon = 30;

export function readView(search: string): View {
	const params = new URLSearchParams(search);
	const cellId = params.get('cell');
	return {
		cellId: cellId && parseCell(cellId) ? cellId : null,
		horizon: params.get('days') === '7' ? 7 : DEFAULT_HORIZON
	};
}

/** Parameter lain di `search` dipertahankan. Pilihan bawaan tidak ditulis. */
export function viewQuery({ cellId, horizon }: View, search = ''): string {
	const params = new URLSearchParams(search);
	params.delete('cell');
	params.delete('days');
	if (cellId) params.set('cell', cellId);
	if (horizon !== DEFAULT_HORIZON) params.set('days', String(horizon));
	return params.size ? `?${params}` : '';
}
