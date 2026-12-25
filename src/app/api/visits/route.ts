import { getRepository } from '@/lib/server/garden/database';
import { getLoginKeys, getViewer, isFromThisSite } from '@/lib/server/garden/owner';
import { loadPublicGarden } from '@/lib/server/garden/visible';
import { getSeoulDay, readVisitor } from '@/lib/server/garden/visits';

/** Only pages a visitor can really open are counted, so made-up addresses cannot fill the table. */
async function readPath(value: unknown): Promise<string | null> {
	if (typeof value !== 'string') return null;
	if (value === '/' || value === '/graph') return value;
	const id = value.match(/^\/notes\/([^/]+)$/)?.[1];
	if (!id) return null;
	const noteId = decodeURIComponent(id);
	return (await loadPublicGarden()).notes.some((note) => note.id === noteId) ? `/notes/${noteId}` : null;
}

export async function POST(request: Request) {
	const secret = getLoginKeys()?.secret;
	if (!secret || !(await isFromThisSite())) return new Response(null, { status: 403 });
	if ((await getViewer()) !== 'visitor') return new Response(null, { status: 204 });

	const value: unknown = await request.json().catch(() => null);
	if (typeof value !== 'object' || value === null || !('path' in value) || !('referrer' in value)) return new Response(null, { status: 400 });
	const day = getSeoulDay(new Date());
	const visitor = readVisitor({
		userAgent: request.headers.get('user-agent') ?? '',
		address: request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? '',
		country: request.headers.get('x-vercel-ip-country') ?? '',
		referrer: typeof value.referrer === 'string' ? value.referrer : '',
		host: request.headers.get('host') ?? '',
		day,
		secret
	});
	const path = visitor && (await readPath(value.path).catch(() => null));
	if (visitor && path) await (await getRepository()).saveVisit(path, day, visitor);
	return new Response(null, { status: 204 });
}
