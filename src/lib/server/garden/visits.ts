import { createHmac } from 'node:crypto';

export interface Visitor {
	id: string;
	country: string;
	referrer: string;
	device: string;
	browser: string;
}

export interface DayCount {
	day: string;
	visitors: number;
	views: number;
}

export interface NamedCount {
	name: string;
	visitors: number;
}

export interface Stats {
	visitors: number;
	views: number;
	days: DayCount[];
	notes: { id: string; title: string; views: number; total: number }[];
	referrers: NamedCount[];
	countries: NamedCount[];
	devices: NamedCount[];
	browsers: NamedCount[];
}

interface VisitRequest {
	userAgent: string;
	address: string;
	country: string;
	referrer: string;
	host: string;
	day: string;
	secret: string;
}

const DAY = 24 * 60 * 60 * 1000;
const ROBOTS = /bot|crawl|spider|slurp|preview|headless|lighthouse|facebookexternalhit|curl|wget|python/i;
// Order matters: Edge, Samsung Internet and Whale also call themselves Chrome, and Chrome calls itself Safari.
const BROWSERS: [RegExp, string][] = [
	[/KAKAOTALK/i, '카카오톡'],
	[/NAVER\(/i, '네이버 앱'],
	[/Whale\//, '웨일'],
	[/SamsungBrowser\//, '삼성 인터넷'],
	[/Edg/, 'Edge'],
	[/Firefox\/|FxiOS/, 'Firefox'],
	[/Chrome\/|CriOS/, 'Chrome'],
	[/Safari\//, 'Safari']
];

/** Korea has no daylight saving time, so its day always starts at 15:00 UTC. */
export const getSeoulDay = (date: Date) => new Date(date.getTime() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);

export const addDays = (day: string, count: number) => new Date(Date.parse(day) + count * DAY).toISOString().slice(0, 10);

function readReferrer(referrer: string, host: string): string {
	if (!URL.canParse(referrer)) return '';
	const url = new URL(referrer);
	return url.host === host ? '' : url.hostname.replace(/^www\./, '').slice(0, 100);
}

/**
 * Keeps only what the statistics need. The address goes into a hash that changes every day,
 * so it is never stored and nobody can be followed from one day to the next.
 */
export function readVisitor({ userAgent, address, country, referrer, host, day, secret }: VisitRequest): Visitor | null {
	if (!userAgent || ROBOTS.test(userAgent)) return null;
	const isTablet = /iPad|Tablet/i.test(userAgent) || (/Android/.test(userAgent) && !/Mobile/.test(userAgent));
	return {
		id: createHmac('sha256', secret).update(`visit:${day}:${address}:${userAgent}`).digest('hex').slice(0, 32),
		country: /^[A-Z]{2}$/.test(country) ? country : '',
		referrer: readReferrer(referrer, host),
		device: isTablet ? '태블릿' : /Mobi|iPhone/i.test(userAgent) ? '휴대폰' : '컴퓨터',
		browser: BROWSERS.find(([pattern]) => pattern.test(userAgent))?.[1] ?? '그 밖의 브라우저'
	};
}

export function fillDays(from: string, to: string, days: DayCount[]): DayCount[] {
	const counts = new Map(days.map((item) => [item.day, item]));
	const length = Math.round((Date.parse(to) - Date.parse(from)) / DAY) + 1;
	return Array.from({ length }, (_, index) => {
		const day = addDays(from, index);
		return counts.get(day) ?? { day, visitors: 0, views: 0 };
	});
}
