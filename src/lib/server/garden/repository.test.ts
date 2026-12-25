import { beforeEach, expect, test } from 'bun:test';
import { PGlite } from '@electric-sql/pglite';
import type { CanvasNote, TextNote } from '@/lib/garden/types';
import { createRepository, type Repository } from './repository';

const at = '2026-12-25T00:00:00.000Z';
const fileId = '0b5e7c1e-1111-4222-8333-444455556666';
const doc = (id: string, changes: Partial<TextNote> = {}): TextNote => ({ id, type: 'doc', format: 'md', title: id, body: '', published: false, createdAt: at, updatedAt: at, ...changes });
const canvas = (id: string, published: boolean): CanvasNote => ({
	id, type: 'canvas', title: id, published, createdAt: at, updatedAt: at,
	items: [{ id: 'item', kind: 'source', x: 10, y: 20, width: 300, source: `file:${fileId}`, title: '' }]
});

let repository: Repository;
beforeEach(async () => {
	const database = new PGlite();
	repository = createRepository(async (text, values) => (await database.query<Record<string, unknown>>(text, values)).rows);
	await repository.prepare();
});

test('a saved note comes back as it was written', async () => {
	await repository.saveNote(doc('text', { body: "it's **bold**", published: true }));
	await repository.saveNote(canvas('board', false));
	expect(await repository.getNote('text')).toMatchObject({ type: 'doc', format: 'md', body: "it's **bold**", published: true, createdAt: at });
	expect(await repository.getNote('board')).toMatchObject({ type: 'canvas', items: canvas('board', false).items });
	expect(await repository.getNote('none')).toBeNull();
});

test('saving again changes the note and keeps when it was planted', async () => {
	await repository.saveNote(doc('text'));
	await repository.saveNote(doc('text', { title: 'new title', createdAt: '2030-01-01T00:00:00.000Z' }));
	expect(await repository.getNote('text')).toMatchObject({ title: 'new title', createdAt: at });
	expect((await repository.loadGarden()).notes).toHaveLength(1);
});

test('deleting a note takes its links with it', async () => {
	await repository.saveNote(doc('one'));
	await repository.saveNote(doc('two'));
	await repository.saveNote(doc('three'));
	await repository.addLink({ a: 'one', b: 'two' });
	await repository.addLink({ a: 'one', b: 'two' });
	await repository.addLink({ a: 'three', b: 'two' });
	expect((await repository.loadGarden()).links).toHaveLength(2);
	await repository.deleteNote('one');
	expect((await repository.loadGarden()).links).toEqual([{ a: 'three', b: 'two' }]);
	await repository.removeLink({ a: 'three', b: 'two' });
	expect((await repository.loadGarden()).links).toEqual([]);
});

test('a file opens to visitors only while a published note uses it', async () => {
	await repository.saveFile({ id: fileId, name: 'a.png', type: 'image/png', size: 3 });
	expect(await repository.getFile(fileId)).toEqual({ id: fileId, name: 'a.png', type: 'image/png', size: 3 });
	await repository.saveNote(canvas('board', false));
	expect(await repository.isFilePublic(fileId)).toBe(false);
	await repository.saveNote(canvas('board', true));
	expect(await repository.isFilePublic(fileId)).toBe(true);
	await repository.deleteNote('board');
	await repository.saveNote(doc('text', { body: `file:${fileId}`, published: true }));
	expect(await repository.isFilePublic(fileId)).toBe(true);
});
