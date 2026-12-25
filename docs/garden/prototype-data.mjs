// Writes prototype-data.js: every published post as plain text, for prototype.html only.
import fs from 'node:fs'; import path from 'node:path'; import matter from 'gray-matter';
const root = 'src/content/markdown-pages', out = [];
const walk = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); e.isDirectory() ? walk(p) : p.endsWith('.mdx') && add(p); } };
function add(p) {
	const { data, content } = matter(fs.readFileSync(p, 'utf8'));
	if (data.draft) return;
	const body = content
		.replace(/^[ \t]*(```|~~~)[\s\S]*?^[ \t]*\1[ \t]*$/gm, '(코드 생략)')
		.replace(/<YouTube id="([\w-]+)"\s*\/>/g, '\nhttps://youtu.be/$1\n')
		.replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
		.replace(/<\/?[A-Za-z][^>]*>/g, '').replace(/&#x20;|&nbsp;/g, ' ').replace(/[*`]/g, '').replace(/\\$/gm, '')
		.replace(/\n{3,}/g, '\n\n').trim();
	out.push({ id: 'p-' + path.relative(root, p).replace(/\.mdx$/, ''), title: String(data.title).trim(), date: new Date(data.date).toISOString().slice(0, 10), tags: (data.tags ?? []).filter(t => t && t !== 'etc').map(String), body });
}
walk(root);
const seen = new Map();
for (const n of out) { const c = (seen.get(n.title) ?? 0) + 1; seen.set(n.title, c); if (c > 1) n.title += ` (${c})`; }
fs.writeFileSync('docs/garden/prototype-data.js', 'window.POSTS=' + JSON.stringify(out).replace(/</g, '\\u003c') + ';\n');
console.log(out.length, 'posts');
