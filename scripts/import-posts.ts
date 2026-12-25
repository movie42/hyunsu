// Moves the published posts into the garden database. Safe to run again: posts already there are left alone.
// Usage: bun scripts/import-posts.ts   (stop the dev server first when no DATABASE_URL is set)
import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { toLink } from '../src/lib/garden/links';
import { getRepository } from '../src/lib/server/garden/database';
import { getTagId, PRIVATE_POSTS, TAG_NAMES, TAGS } from './tags';

const root = 'src/content/markdown-pages';
const repository = await getRepository();
const existing = new Set((await repository.loadGarden()).notes.map((note) => note.id));
const at = new Date().toISOString();
let imported = 0;

for (const title of TAG_NAMES) {
	const id = getTagId(title);
	if (!existing.has(id)) await repository.saveNote({ id, type: 'interest', format: 'md', title, body: '', published: false, createdAt: at, updatedAt: at });
}

for (const file of fs.readdirSync(root, { recursive: true, encoding: 'utf8' }).filter((name) => name.endsWith('.mdx'))) {
	const { data, content } = matter(fs.readFileSync(path.join(root, file), 'utf8'));
	const id = path.basename(file, '.mdx');
	if (data.draft || existing.has(id)) continue;
	const tags = TAGS[id];
	if (!tags) throw new Error(`${id} has no tags. Add them to scripts/tags.ts.`);

	const createdAt = new Date(data.date).toISOString();
	await repository.saveNote({ id, type: 'doc', format: 'mdx', title: String(data.title).trim(), body: content.trim(), published: !PRIVATE_POSTS.includes(id), createdAt, updatedAt: createdAt });
	for (const tag of tags) {
		const link = toLink(id, getTagId(tag));
		if (link) await repository.addLink(link);
	}
	imported += 1;
}

const garden = await repository.loadGarden();
console.log(`${imported} posts imported. Now ${garden.notes.length} notes, ${garden.links.length} links.`);
process.exit(0);
