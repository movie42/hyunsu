import { getRepository } from '@/lib/server/garden/database';
import { getDownloadAddress, getFileHeaders, readLocalFile, usesLocalFiles, writeLocalFile } from '@/lib/server/garden/files';
import { canWrite, getViewer } from '@/lib/server/garden/owner';

type Context = { params: Promise<{ id: string }> };

async function findFile(params: Context['params']) {
	const { id } = await params;
	return /^[0-9a-f-]{36}$/.test(id) ? (await getRepository()).getFile(id) : null;
}

export async function GET(_request: Request, { params }: Context) {
	const file = await findFile(params);
	const canRead = file && ((await getViewer()) === 'owner' || (await (await getRepository()).isFilePublic(file.id)));
	if (!file || !canRead) return new Response(null, { status: 404 });

	if (!usesLocalFiles()) {
		return new Response(null, { status: 302, headers: { location: await getDownloadAddress(file), 'cache-control': 'private, max-age=1800' } });
	}
	const { type, disposition } = getFileHeaders(file);
	return new Response(new Uint8Array(await readLocalFile(file.id)), {
		headers: { 'content-type': type, 'content-disposition': disposition, 'content-security-policy': 'sandbox', 'x-content-type-options': 'nosniff' }
	});
}

/** Local development only. With R2 the browser uploads to the bucket. */
export async function PUT(request: Request, { params }: Context) {
	if (!usesLocalFiles() || !(await canWrite())) return new Response(null, { status: 403 });
	const file = await findFile(params);
	if (!file) return new Response(null, { status: 404 });
	await writeLocalFile(file.id, new Uint8Array(await request.arrayBuffer()));
	return new Response(null, { status: 204 });
}
