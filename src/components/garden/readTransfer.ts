import { readSource } from '@/lib/garden/source';

/** What a paste or a drop carries. Read at once, because the browser empties it after the event. */
export function readTransfer(transfer: DataTransfer): { files: File[]; addresses: string[]; text: string } {
	const files = [...transfer.files];
	if (files.length > 0) return { files, addresses: [], text: '' };

	const text = (transfer.getData('text/uri-list') || transfer.getData('text/plain')).trim();
	const html = text ? '' : transfer.getData('text/html');
	const image = html ? new DOMParser().parseFromString(html, 'text/html').querySelector('img')?.src : undefined;
	const lines = (image ?? text).split(/\s*\n\s*/).filter(Boolean);
	return lines.length > 0 && lines.every((line) => readSource(line)) ? { files, addresses: lines, text: '' } : { files, addresses: [], text };
}
