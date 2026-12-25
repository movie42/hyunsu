import { beforeEach, expect, test } from 'bun:test';
import { PGlite } from '@electric-sql/pglite';
import type { TextNote } from '@/lib/garden/types';
import { createRepository, type Repository } from './repository';
import { fillDays, getSeoulDay, readVisitor } from './visits';

const chrome = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36';
const iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.0 Mobile/15E148 Safari/604.1';
const base = { userAgent: chrome, address: '1.2.3.4', country: 'KR', referrer: 'https://www.google.com/search?q=secret', host: 'blog.hyunsu.info', day: '2026-12-25', secret: 's' };
const at = '2026-12-01T00:00:00.000Z';
const note: TextNote = { id: 'one', type: 'doc', format: 'md', title: 'One', body: '', published: true, createdAt: at, updatedAt: at };

let repository: Repository;
beforeEach(async () => {
	const database = new PGlite();
	repository = createRepository(async (text, values) => (await database.query<Record<string, unknown>>(text, values)).rows);
	await repository.prepare();
	await repository.saveNote(note);
});

test('days change at midnight in Korea', () => {
	expect(getSeoulDay(new Date('2026-12-25T14:59:00Z'))).toBe('2026-12-25');
	expect(getSeoulDay(new Date('2026-12-25T15:00:00Z'))).toBe('2026-12-26');
});

test('a visitor is described without the address or the search words', () => {
	const visitor = readVisitor(base);
	expect(visitor).toMatchObject({ country: 'KR', referrer: 'google.com', device: '컴퓨터', browser: 'Chrome' });
	expect(JSON.stringify(visitor)).not.toMatch(/1\.2\.3\.4|secret/);
	expect(readVisitor({ ...base, userAgent: iphone })).toMatchObject({ device: '휴대폰', browser: 'Safari' });
	expect(readVisitor({ ...base, referrer: 'https://blog.hyunsu.info/graph' })?.referrer).toBe('');
	expect(readVisitor({ ...base, referrer: 'nonsense' })?.referrer).toBe('');
});

test('the same person gets a new id the next day', () => {
	expect(readVisitor(base)?.id).toBe(readVisitor(base)?.id);
	expect(readVisitor({ ...base, day: '2026-12-26' })?.id).not.toBe(readVisitor(base)?.id);
	expect(readVisitor({ ...base, address: '5.6.7.8' })?.id).not.toBe(readVisitor(base)?.id);
});

test('robots are not visitors', () => {
	expect(readVisitor(base)).not.toBeNull();
	expect(readVisitor({ ...base, userAgent: 'Mozilla/5.0 (compatible; Googlebot/2.1)' })).toBeNull();
	expect(readVisitor({ ...base, userAgent: '' })).toBeNull();
});

test('opening a note again on the same day counts once', async () => {
	const first = readVisitor(base);
	const second = readVisitor({ ...base, address: '5.6.7.8', userAgent: iphone, country: 'US', referrer: '' });
	if (!first || !second) throw new Error('visitors expected');
	await repository.saveVisit('/notes/one', '2026-12-25', first);
	await repository.saveVisit('/notes/one', '2026-12-25', first);
	await repository.saveVisit('/', '2026-12-25', first);
	await repository.saveVisit('/notes/one', '2026-12-25', second);
	await repository.saveVisit('/notes/one', '2026-12-01', second);
	await repository.saveNote({ ...note, id: 'folder', type: 'interest' });
	await repository.saveVisit('/notes/folder', '2026-12-01', second);

	const stats = await repository.loadStats('2026-12-24', '2026-12-25');
	expect(stats).toMatchObject({ visitors: 2, views: 3, notes: [{ id: 'one', title: 'One', views: 2, total: 3 }] });
	expect(stats.days).toEqual([{ day: '2026-12-24', visitors: 0, views: 0 }, { day: '2026-12-25', visitors: 2, views: 3 }]);
	expect(stats.countries).toEqual([{ name: 'KR', visitors: 1 }, { name: 'US', visitors: 1 }]);
	expect(stats.referrers).toEqual([{ name: 'google.com', visitors: 1 }]);
	expect(await repository.loadViewCounts()).toEqual({ one: 3, folder: 1 });
});

test('days without visits are filled across months', () => {
	expect(fillDays('2026-11-30', '2026-12-01', []).map((item) => item.day)).toEqual(['2026-11-30', '2026-12-01']);
});
