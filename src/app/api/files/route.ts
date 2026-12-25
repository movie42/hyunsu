import { randomUUID } from 'node:crypto';
import { getRepository } from '@/lib/server/garden/database';
import { getUploadAddress, MAX_FILE_SIZE } from '@/lib/server/garden/files';
import { canWrite } from '@/lib/server/garden/owner';

export async function POST(request: Request) {
	if (!(await canWrite())) return new Response(null, { status: 403 });
	const value: unknown = await request.json().catch(() => null);
	if (typeof value !== 'object' || value === null || !('name' in value) || !('type' in value) || !('size' in value)) return new Response(null, { status: 400 });
	const { name, type, size } = value;
	if (typeof name !== 'string' || typeof type !== 'string' || typeof size !== 'number') return new Response(null, { status: 400 });
	if (size > MAX_FILE_SIZE) return new Response(null, { status: 413 });

	const file = { id: randomUUID(), name: name.slice(0, 200), type: type.slice(0, 100), size };
	await (await getRepository()).saveFile(file);
	return Response.json({ file, uploadAddress: await getUploadAddress(file) });
}
