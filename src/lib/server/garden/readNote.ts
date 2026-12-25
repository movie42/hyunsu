import type { CanvasItem, Note, NoteSummary } from '@/lib/garden/types';

type Fields = Record<string, unknown>;

const isFields = (value: unknown): value is Fields => typeof value === 'object' && value !== null && !Array.isArray(value);

/** Database rows carry dates as Date objects, requests as ISO text. */
function readDate(value: unknown): string | null {
	if (!(value instanceof Date) && typeof value !== 'string') return null;
	const date = new Date(value);
	return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export function isNoteId(value: unknown): value is string {
	return typeof value === 'string' && /^[\p{L}\p{N}_().-]{1,120}$/u.test(value);
}

export function readSummary(value: unknown): NoteSummary | null {
	if (!isFields(value)) return null;
	const { id, type, title, published } = value;
	const createdAt = readDate(value.createdAt);
	const updatedAt = readDate(value.updatedAt);
	if (!isNoteId(id) || (type !== 'doc' && type !== 'canvas' && type !== 'interest')) return null;
	if (typeof title !== 'string' || title.length > 300 || typeof published !== 'boolean' || !createdAt || !updatedAt) return null;
	return { id, type, title, published, createdAt, updatedAt };
}

function readItem(value: unknown): CanvasItem | null {
	if (!isFields(value)) return null;
	const { id, kind, x, y, width } = value;
	if (typeof id !== 'string' || !isPosition(x) || !isPosition(y) || !isPosition(width) || width <= 0) return null;
	const base = { id, x, y, width };
	if (kind === 'text') {
		const { look, text } = value;
		if (typeof text !== 'string' || (look !== 'plain' && look !== 'memo' && look !== 'large')) return null;
		return { ...base, kind, look, text };
	}
	if (kind === 'source') {
		const { source, title } = value;
		if (typeof source !== 'string' || typeof title !== 'string') return null;
		return { ...base, kind, source, title };
	}
	return null;
}

const isPosition = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);

/** Reads a note from a request or a database row. Returns null when any part has the wrong shape. */
export function readNote(value: unknown): Note | null {
	const summary = readSummary(value);
	if (!summary || !isFields(value)) return null;
	if (summary.type === 'canvas') {
		if (!Array.isArray(value.items)) return null;
		const items = value.items.map(readItem).filter((item): item is CanvasItem => item !== null);
		return items.length === value.items.length ? { ...summary, type: 'canvas', items } : null;
	}
	const { format, body } = value;
	if (typeof body !== 'string' || (format !== 'md' && format !== 'mdx')) return null;
	return { ...summary, type: summary.type, format, body };
}
