import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { AwsClient } from 'aws4fetch';
import type { GardenFile } from '@/lib/garden/types';

export const MAX_FILE_SIZE = 100 * 1024 * 1024;
const LOCAL_FOLDER = '.garden/files';

function getBucket() {
	const { R2_ACCOUNT_ID, R2_BUCKET, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY } = process.env;
	if (!R2_ACCOUNT_ID || !R2_BUCKET || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY) return null;
	return {
		client: new AwsClient({ accessKeyId: R2_ACCESS_KEY_ID, secretAccessKey: R2_SECRET_ACCESS_KEY, service: 's3', region: 'auto' }),
		url: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com/${R2_BUCKET}`
	};
}

export const usesLocalFiles = () => getBucket() === null && process.env.NODE_ENV !== 'production';

async function signAddress(id: string, method: 'GET' | 'PUT', query: Record<string, string>, requestHeaders?: HeadersInit): Promise<string> {
	const bucket = getBucket();
	if (!bucket) throw new Error('R2 keys are missing');
	const url = new URL(`${bucket.url}/${id}`);
	for (const [name, value] of Object.entries(query)) url.searchParams.set(name, value);
	const signed = await bucket.client.sign(url.toString(), { method, headers: requestHeaders, aws: { signQuery: true } });
	return signed.url;
}

/** The browser sends the file straight to storage, because a Vercel function accepts only small bodies. */
export async function getUploadAddress(file: GardenFile): Promise<string> {
	return usesLocalFiles() ? `/api/files/${file.id}` : signAddress(file.id, 'PUT', { 'X-Amz-Expires': '600' });
}

const canShow = (type: string) => /^(image|video|audio)\//.test(type) || type === 'application/pdf';

/** Types a browser could run as a page of this site are only ever downloaded. */
export function getFileHeaders({ name, type }: GardenFile) {
	const place = canShow(type) ? 'inline' : 'attachment';
	return {
		type: canShow(type) ? type : 'application/octet-stream',
		disposition: `${place}; filename*=UTF-8''${encodeURIComponent(name)}`
	};
}

export async function getDownloadAddress(file: GardenFile): Promise<string> {
	const { type, disposition } = getFileHeaders(file);
	return signAddress(file.id, 'GET', {
		'X-Amz-Expires': '3600',
		'response-content-type': type,
		'response-content-disposition': disposition
	});
}

export const readLocalFile = (id: string) => readFile(`${LOCAL_FOLDER}/${id}`);

export async function writeLocalFile(id: string, content: Uint8Array) {
	await mkdir(LOCAL_FOLDER, { recursive: true });
	await writeFile(`${LOCAL_FOLDER}/${id}`, content);
}

export async function storeFile(file: GardenFile, content: Uint8Array<ArrayBuffer>) {
	if (usesLocalFiles()) return writeLocalFile(file.id, content);
	const response = await fetch(await getUploadAddress(file), { method: 'PUT', body: content });
	if (!response.ok) throw new Error(`R2 refused the file: ${response.status}`);
}
