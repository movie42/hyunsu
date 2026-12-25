import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies, headers } from 'next/headers';

export const OWNER_LOGIN = 'movie42';
export const SESSION_COOKIE = 'garden-session';
/** Set while the owner looks at the garden the way a visitor does. */
export const VISITOR_COOKIE = 'garden-as-visitor';
export const SESSION_SECONDS = 30 * 24 * 60 * 60;

const sign = (value: string, secret: string) => createHmac('sha256', secret).update(`garden:${value}`).digest('hex');

export function createSession(secret: string, now: number): string {
	const end = String(now + SESSION_SECONDS * 1000);
	return `${end}.${sign(end, secret)}`;
}

export function isOwnerSession(session: string | undefined, secret: string, now: number): boolean {
	const [end, signature] = session?.split('.') ?? [];
	if (!end || !signature) return false;
	const expected = Buffer.from(sign(end, secret));
	const received = Buffer.from(signature);
	return expected.length === received.length && timingSafeEqual(expected, received) && Number(end) > now;
}

/** The GitHub App made for Keystatic also signs the owner in here, so its keys keep their names. */
export function getLoginKeys() {
	const clientId = process.env.KEYSTATIC_GITHUB_CLIENT_ID;
	const clientSecret = process.env.KEYSTATIC_GITHUB_CLIENT_SECRET;
	const secret = process.env.KEYSTATIC_SECRET;
	return clientId && clientSecret && secret ? { clientId, clientSecret, secret } : null;
}

async function isSignedIn(): Promise<boolean> {
	// Reading the cookie first keeps every page rendered per request, even when the login keys are missing.
	const session = (await cookies()).get(SESSION_COOKIE)?.value;
	if (process.env.NODE_ENV === 'development') return true;
	const keys = getLoginKeys();
	return keys !== null && isOwnerSession(session, keys.secret, Date.now());
}

export async function getViewer(): Promise<'owner' | 'owner-as-visitor' | 'visitor'> {
	if (!(await isSignedIn())) return 'visitor';
	return (await cookies()).has(VISITOR_COOKIE) ? 'owner-as-visitor' : 'owner';
}

export async function isFromThisSite(): Promise<boolean> {
	const requestHeaders = await headers();
	const origin = requestHeaders.get('origin');
	return origin !== null && URL.canParse(origin) && new URL(origin).host === requestHeaders.get('host');
}

/** Writes also need to come from this site, so another page cannot use the owner's session. */
export async function canWrite(): Promise<boolean> {
	return (await isFromThisSite()) && isSignedIn();
}
