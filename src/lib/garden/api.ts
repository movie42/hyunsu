import type { GardenFile, GardenLink, Note } from './types';

/** Browsers refuse keepalive requests over 64KB. Korean takes 3 bytes a letter. */
export const KEEPALIVE_LENGTH = 20_000;

async function send(address: string, method: 'POST' | 'PUT' | 'DELETE', content?: unknown): Promise<Response> {
	const body = content === undefined ? undefined : JSON.stringify(content);
	// Browsers cancel a request when the page closes, except small ones marked keepalive.
	const response = await fetch(address, { method, body, headers: { 'content-type': 'application/json' }, keepalive: (body?.length ?? 0) < KEEPALIVE_LENGTH });
	if (!response.ok) throw new Error(`${method} ${address} failed: ${response.status}`);
	return response;
}

const noteAddress = (id: string) => `/api/notes/${encodeURIComponent(id)}`;

export const saveNote = (note: Note) => send(noteAddress(note.id), 'PUT', note);
export const deleteNote = (id: string) => send(noteAddress(id), 'DELETE');
export const saveLink = (link: GardenLink) => send('/api/links', 'PUT', link);
export const deleteLink = (link: GardenLink) => send('/api/links', 'DELETE', link);
export const seeAsVisitor = () => send('/api/visitor', 'PUT');
export const seeAsOwner = () => send('/api/visitor', 'DELETE');

export async function uploadFile(content: File): Promise<GardenFile> {
	const response = await send('/api/files', 'POST', { name: content.name, type: content.type, size: content.size });
	const { file, uploadAddress }: { file: GardenFile; uploadAddress: string } = await response.json();
	const upload = await fetch(uploadAddress, { method: 'PUT', body: content });
	if (!upload.ok) throw new Error(`Upload failed: ${upload.status}`);
	return file;
}

export async function importAddress(address: string): Promise<{ source: string; title: string; file?: GardenFile }> {
	return (await send('/api/import', 'POST', { address })).json();
}

export const reportVisit = (path: string, referrer: string) => send('/api/visits', 'POST', { path, referrer });
