export type SourceKind =
	| { kind: 'youtube'; videoId: string; start: number }
	| { kind: 'file'; fileId: string }
	| { kind: 'image'; url: string }
	| { kind: 'page'; url: string };

const FILE_PATTERN = /^file:([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/;
const YOUTUBE_HOSTS = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com']);

function readStart(value: string | null): number {
	const parts = value?.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/);
	if (!parts) return 0;
	return Number(parts[1] ?? 0) * 3600 + Number(parts[2] ?? 0) * 60 + Number(parts[3] ?? 0);
}

function readVideoId(url: URL): string | null {
	const [first, second] = url.pathname.split('/').filter(Boolean);
	const id =
		url.hostname === 'youtu.be'
			? first
			: YOUTUBE_HOSTS.has(url.hostname)
				? (url.searchParams.get('v') ?? (['shorts', 'embed', 'live'].includes(first ?? '') ? second : undefined))
				: undefined;
	return id && /^[\w-]{11}$/.test(id) ? id : null;
}

/** Reads text that is nothing but one address. Anything else is ordinary writing. */
export function readSource(text: string): SourceKind | null {
	const value = text.trim();
	const file = value.match(FILE_PATTERN);
	if (file?.[1]) return { kind: 'file', fileId: file[1] };
	if (/\s/.test(value) || !/^https?:\/\//.test(value) || !URL.canParse(value)) return null;

	const url = new URL(value);
	const videoId = readVideoId(url);
	if (videoId) return { kind: 'youtube', videoId, start: readStart(url.searchParams.get('t')) };
	if (/\.(png|jpe?g|gif|webp|avif|svg)$/i.test(url.pathname)) return { kind: 'image', url: value };
	return { kind: 'page', url: value };
}
