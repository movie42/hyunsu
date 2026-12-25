import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { createSession, getLoginKeys, OWNER_LOGIN, SESSION_COOKIE, SESSION_SECONDS } from '@/lib/server/garden/owner';

async function readText(response: Response, name: string): Promise<string | null> {
	const value: unknown = response.ok ? await response.json() : null;
	const field = typeof value === 'object' && value !== null ? Object.entries(value).find(([key]) => key === name)?.[1] : null;
	return typeof field === 'string' ? field : null;
}

export async function GET(request: Request) {
	const keys = getLoginKeys();
	const { searchParams } = new URL(request.url);
	const code = searchParams.get('code');
	const state = searchParams.get('state');
	const cookieStore = await cookies();
	if (!keys || !code || !state || state !== cookieStore.get('garden-login')?.value) return new Response('로그인하지 못했어요.', { status: 400 });

	const token = await readText(
		await fetch('https://github.com/login/oauth/access_token', {
			method: 'POST',
			headers: { accept: 'application/json', 'content-type': 'application/json' },
			body: JSON.stringify({ client_id: keys.clientId, client_secret: keys.clientSecret, code })
		}),
		'access_token'
	);
	const login = token && (await readText(await fetch('https://api.github.com/user', { headers: { authorization: `Bearer ${token}`, 'user-agent': 'garden' } }), 'login'));
	if (login !== OWNER_LOGIN) return new Response('이 가든의 주인만 로그인할 수 있어요.', { status: 403 });

	cookieStore.delete({ name: 'garden-login', path: '/api/login' });
	cookieStore.set(SESSION_COOKIE, createSession(keys.secret, Date.now()), { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', maxAge: SESSION_SECONDS, path: '/' });
	redirect('/');
}
