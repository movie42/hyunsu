import { importAddress } from '@/lib/server/garden/importAddress';
import { canWrite } from '@/lib/server/garden/owner';

export async function POST(request: Request) {
	if (!(await canWrite())) return new Response(null, { status: 403 });
	const value: unknown = await request.json().catch(() => null);
	if (typeof value !== 'object' || value === null || !('address' in value) || typeof value.address !== 'string') return new Response(null, { status: 400 });
	const { address } = value;
	try {
		return Response.json(await importAddress(address));
	} catch (error) {
		console.warn('Could not import the address', error);
		return Response.json({ source: address, title: '' });
	}
}
