import { randomUUID } from 'node:crypto';
import { cookies } from 'next/headers';
import { getLoginKeys } from '@/lib/server/garden/owner';

export async function GET(request: Request) {
	const keys = getLoginKeys();
	if (!keys) return new Response('Not Found', { status: 404 });
	const state = randomUUID();
	(await cookies()).set('garden-login', state, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', maxAge: 600, path: '/api/login' });
	const url = new URL('https://github.com/login/oauth/authorize');
	url.searchParams.set('client_id', keys.clientId);
	url.searchParams.set('redirect_uri', new URL('/api/login/callback', request.url).toString());
	url.searchParams.set('state', state);
	return Response.redirect(url);
}
