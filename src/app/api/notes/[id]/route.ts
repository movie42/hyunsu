import { getRepository } from '@/lib/server/garden/database';
import { canWrite } from '@/lib/server/garden/owner';
import { readNote } from '@/lib/server/garden/readNote';

type Context = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: Context) {
	if (!(await canWrite())) return new Response(null, { status: 403 });
	const note = readNote(await request.json().catch(() => null));
	if (!note || note.id !== decodeURIComponent((await params).id)) return new Response(null, { status: 400 });
	await (await getRepository()).saveNote(note);
	return new Response(null, { status: 204 });
}

export async function DELETE(_request: Request, { params }: Context) {
	if (!(await canWrite())) return new Response(null, { status: 403 });
	await (await getRepository()).deleteNote(decodeURIComponent((await params).id));
	return new Response(null, { status: 204 });
}
