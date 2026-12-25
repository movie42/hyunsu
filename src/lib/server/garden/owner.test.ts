import { expect, test } from 'bun:test';
import { createSession, isOwnerSession } from './owner';
import { readNote } from './readNote';

const secret = 'a-secret-that-is-long-enough';
const now = Date.parse('2026-12-25T00:00:00Z');
const day = 24 * 60 * 60 * 1000;

test('the session the owner receives is accepted until it ends', () => {
	const session = createSession(secret, now);
	expect(isOwnerSession(session, secret, now + day)).toBe(true);
	expect(isOwnerSession(session, secret, now + 31 * day)).toBe(false);
});

test('a changed or foreign session is refused', () => {
	const session = createSession(secret, now);
	expect(isOwnerSession(session, secret, now)).toBe(true);
	const [, signature] = session.split('.');
	expect(isOwnerSession(`${now + 365 * day}.${signature}`, secret, now)).toBe(false);
	expect(isOwnerSession(createSession('another-secret', now), secret, now)).toBe(false);
	expect(isOwnerSession('', secret, now)).toBe(false);
	expect(isOwnerSession(undefined, secret, now)).toBe(false);
});

test('a note with a wrong shape is not read', () => {
	const at = '2026-12-25T00:00:00.000Z';
	const good = { id: 'one', type: 'canvas', title: '', published: false, createdAt: at, updatedAt: at, items: [{ id: 'i', kind: 'text', look: 'memo', text: '', x: 1, y: 1, width: 10 }] };
	expect(readNote(good)).not.toBeNull();
	expect(readNote({ ...good, id: '../one' })).toBeNull();
	expect(readNote({ ...good, items: [{ ...good.items[0], x: '1' }] })).toBeNull();
	expect(readNote({ ...good, type: 'doc' })).toBeNull();
});
