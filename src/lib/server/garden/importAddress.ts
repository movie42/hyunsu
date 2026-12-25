import { randomUUID } from 'node:crypto';
import { fromHtml } from 'hast-util-from-html';
import { visit } from 'unist-util-visit';
import type { GardenFile } from '@/lib/garden/types';
import { readSource } from '@/lib/garden/source';
import { getRepository } from './database';
import { storeFile } from './files';

const MAX_IMAGE_SIZE = 20 * 1024 * 1024;

const isPublicHost = ({ protocol, hostname }: URL) =>
	/^https?:$/.test(protocol) && hostname.includes('.') && !/^[\d.]+$|^\[|\.(local|internal|localhost)$/.test(hostname);

/** Follows redirects one at a time, so a public address cannot lead to a private one. */
async function openAddress(address: string): Promise<Response | null> {
	let url = new URL(address);
	for (let step = 0; step < 5; step += 1) {
		if (!isPublicHost(url)) return null;
		const response = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(8000), headers: { 'user-agent': 'Mozilla/5.0 (compatible; garden)' } });
		const next = response.headers.get('location');
		if (response.status < 300 || response.status >= 400 || !next) return response;
		url = new URL(next, url);
	}
	return null;
}

function readTitle(html: string): string {
	let title = '';
	let socialTitle = '';
	visit(fromHtml(html), 'element', (node) => {
		if (node.tagName === 'meta' && node.properties.property === 'og:title') socialTitle ||= String(node.properties.content ?? '');
		if (node.tagName === 'title') title ||= node.children.map((child) => (child.type === 'text' ? child.value : '')).join('');
	});
	return (socialTitle || title).trim().slice(0, 200);
}

/** Copies a web image into storage. For a video or a page it finds the title. */
export async function importAddress(address: string): Promise<{ source: string; title: string; file?: GardenFile }> {
	const unchanged = { source: address, title: '' };
	const source = readSource(address);
	if (!source || source.kind === 'file') return unchanged;

	if (source.kind === 'youtube') {
		const video = `https://www.youtube.com/watch?v=${source.videoId}`;
		const response = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(video)}`, { signal: AbortSignal.timeout(8000) });
		const details: unknown = response.ok ? await response.json() : null;
		const title = typeof details === 'object' && details !== null && 'title' in details ? String(details.title) : '';
		return { source: address, title };
	}

	const response = await openAddress(address);
	if (!response?.ok) return unchanged;
	const type = response.headers.get('content-type')?.split(';')[0]?.trim() ?? '';
	if (type === 'text/html') return { source: address, title: readTitle(await response.text()) };
	if (!type.startsWith('image/') || Number(response.headers.get('content-length') ?? 0) > MAX_IMAGE_SIZE) return unchanged;

	const content = new Uint8Array(await response.arrayBuffer());
	if (content.byteLength > MAX_IMAGE_SIZE) return unchanged;
	const file = { id: randomUUID(), name: new URL(address).pathname.split('/').pop() || 'image', type, size: content.byteLength };
	await storeFile(file, content);
	await (await getRepository()).saveFile(file);
	return { source: `file:${file.id}`, title: new URL(address).hostname, file };
}
