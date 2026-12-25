import { expect, test } from 'bun:test';
import { readSource } from './source';

test.each([
	['https://youtu.be/QVu8Whf0oow?si=abc&t=1419', { kind: 'youtube', videoId: 'QVu8Whf0oow', start: 1419 }],
	['https://www.youtube.com/watch?v=G_dVwrhvkBI&t=1m5s', { kind: 'youtube', videoId: 'G_dVwrhvkBI', start: 65 }],
	['https://www.youtube.com/shorts/G_dVwrhvkBI', { kind: 'youtube', videoId: 'G_dVwrhvkBI', start: 0 }],
	['https://example.com/a.png?w=10', { kind: 'image', url: 'https://example.com/a.png?w=10' }],
	['https://example.com/post', { kind: 'page', url: 'https://example.com/post' }],
	['file:0b5e7c1e-1111-4222-8333-444455556666', { kind: 'file', fileId: '0b5e7c1e-1111-4222-8333-444455556666' }]
] as const)('reads %s', (text, expected) => {
	expect(readSource(text)).toEqual(expected);
});

test('ordinary writing and unsafe addresses are not sources', () => {
	expect(readSource('https://example.com/post')).not.toBeNull();
	expect(readSource('see https://example.com')).toBeNull();
	expect(readSource('javascript:alert(1)')).toBeNull();
});
