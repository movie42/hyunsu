import { expect, test } from 'bun:test';
import { getThread } from './comments';

test('a post commented on before the garden keeps its old thread', () => {
	expect(getThread({ id: 'sale-chair', type: 'doc', published: true })).toEqual({ term: 'posts/etc/sale-chair', isExact: false });
	expect(getThread({ id: '2023yearreview', type: 'doc', published: true })).toEqual({ term: 'posts/programming/2023yearreview', isExact: false });
});

test('other notes get a thread of their own, matched exactly', () => {
	expect(getThread({ id: 'module', type: 'doc', published: true })).toEqual({ term: 'notes/module', isExact: true });
	expect(getThread({ id: 'sheet', type: 'canvas', published: true })).toEqual({ term: 'notes/sheet', isExact: true });
});

test('private notes and interests have no comments', () => {
	expect(getThread({ id: 'sale-chair', type: 'doc', published: false })).toBeNull();
	expect(getThread({ id: 'topic-cs', type: 'interest', published: true })).toBeNull();
});
