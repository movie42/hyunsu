import type { CanvasNote, NoteType, TextNote } from '@/lib/garden/types';

export function createNote(type: 'canvas', title?: string): CanvasNote;
export function createNote(type: 'doc' | 'interest', title?: string): TextNote;
export function createNote(type: NoteType, title?: string): CanvasNote | TextNote;
export function createNote(type: NoteType, title = ''): CanvasNote | TextNote {
	const now = new Date().toISOString();
	const base = { id: crypto.randomUUID(), title, published: false, createdAt: now, updatedAt: now };
	return type === 'canvas' ? { ...base, type, items: [] } : { ...base, type, format: 'md', body: '' };
}
