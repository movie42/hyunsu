import { cookies } from 'next/headers';
import { canWrite, VISITOR_COOKIE } from '@/lib/server/garden/owner';

export async function PUT() {
	if (!(await canWrite())) return new Response(null, { status: 403 });
	(await cookies()).set(VISITOR_COOKIE, '1', { httpOnly: true, sameSite: 'lax', path: '/' });
	return new Response(null, { status: 204 });
}

export async function DELETE() {
	(await cookies()).delete(VISITOR_COOKIE);
	return new Response(null, { status: 204 });
}
