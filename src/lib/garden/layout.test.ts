import { expect, test } from 'bun:test';
import { findNodeAt, getBounds, insertSources, moveToFront, pickLabels } from './layout';

test('pasted addresses get a paragraph of their own', () => {
	expect(insertSources('앞 뒤', 2, 2, ['https://a.com', 'https://b.com'])).toEqual({ text: '앞 \n\nhttps://a.com\n\nhttps://b.com\n\n뒤', caret: 34 });
	expect(insertSources('', 0, 0, ['https://a.com']).text).toBe('https://a.com\n\n');
	expect(insertSources('줄\n\n', 3, 3, ['https://a.com']).text).toBe('줄\n\nhttps://a.com\n\n');
});

test('a label that would cover an earlier one is left out', () => {
	const label = (id: string, x: number, priority: number) => ({ id, x, y: 0, width: 40, height: 12, priority });
	expect([...pickLabels([label('small', 10, 1), label('big', 0, 9), label('far', 200, 0)])].sort()).toEqual(['big', 'far']);
});

test('bounds hold every box, and nothing has no bounds', () => {
	expect(getBounds([{ x: 0, y: 10, width: 20, height: 20 }, { x: -5, y: 40, width: 10, height: 5 }])).toEqual({ left: -5, top: 10, right: 20, bottom: 45 });
	expect(getBounds([])).toBeNull();
});

test('the front item is drawn last', () => {
	expect(moveToFront([{ id: 'a' }, { id: 'b' }, { id: 'c' }], 'a').map((item) => item.id)).toEqual(['b', 'c', 'a']);
});

test('the pointer finds the nearest node it touches, with a little room around small ones', () => {
	const nodes = [{ id: 'big', x: 0, y: 0, radius: 20 }, { id: 'small', x: 26, y: 0, radius: 4 }];
	expect(findNodeAt(nodes, { x: 5, y: 5 }, 4)?.id).toBe('big');
	expect(findNodeAt(nodes, { x: 23, y: 0 }, 4)?.id).toBe('small');
	expect(findNodeAt(nodes, { x: 33, y: 0 }, 4)?.id).toBe('small');
	expect(findNodeAt(nodes, { x: 60, y: 0 }, 4)).toBeNull();
});
