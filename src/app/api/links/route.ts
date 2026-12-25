import { toLink } from '@/lib/garden/links';
import { getRepository } from '@/lib/server/garden/database';
import { canWrite } from '@/lib/server/garden/owner';
import { isNoteId } from '@/lib/server/garden/readNote';

async function readLink(request: Request) {
	const value: unknown = await request.json().catch(() => null);
	if (typeof value !== 'object' || value === null || !('a' in value) || !('b' in value)) return null;
	return isNoteId(value.a) && isNoteId(value.b) ? toLink(value.a, value.b) : null;
}

export async function PUT(request: Request) {
	if (!(await canWrite())) return new Response(null, { status: 403 });
	const link = await readLink(request);
	if (!link) return new Response(null, { status: 400 });
	await (await getRepository()).addLink(link);
	return new Response(null, { status: 204 });
}

export async function DELETE(request: Request) {
	if (!(await canWrite())) return new Response(null, { status: 403 });
	const link = await readLink(request);
	if (!link) return new Response(null, { status: 400 });
	await (await getRepository()).removeLink(link);
	return new Response(null, { status: 204 });
}
