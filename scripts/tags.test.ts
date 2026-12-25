import { expect, test } from 'bun:test';
import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { TAGS } from './tags';

const root = 'src/content/markdown-pages';
const posts = fs
	.readdirSync(root, { recursive: true, encoding: 'utf8' })
	.filter((name) => name.endsWith('.mdx'))
	.map((name) => ({ id: path.basename(name, '.mdx'), ...matter(fs.readFileSync(path.join(root, name), 'utf8')) }))
	.filter(({ data }) => !data.draft);

/** The same word written in Korean in some posts. */
const KOREAN: Record<string, string> = { JavaScript: '자바스크립트', React: '리액트', TypeScript: '타입스크립트', Canvas: '캔버스' };

test('every imported post has three different tags', () => {
	expect(posts.map(({ id }) => id).filter((id) => new Set(TAGS[id]).size !== 3)).toEqual([]);
	expect(Object.keys(TAGS).length).toBe(posts.length);
});

test('every tag is a word taken from its post', () => {
	const invented = posts.flatMap(({ id, data, content }) => {
		const text = `${data.title} ${content}`.toLowerCase();
		return (TAGS[id] ?? []).filter((tag) => !text.includes(tag.toLowerCase()) && !text.includes(KOREAN[tag] ?? tag.toLowerCase())).map((tag) => `${id}: ${tag}`);
	});
	expect(invented).toEqual([]);
});
