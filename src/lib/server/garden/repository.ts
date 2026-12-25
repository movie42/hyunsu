import type { Garden, GardenFile, GardenLink, Note, NoteSummary } from '@/lib/garden/types';
import { readNote, readSummary } from './readNote';
import { fillDays, type NamedCount, type Stats, type Visitor } from './visits';

export type Query = (text: string, values?: unknown[]) => Promise<Record<string, unknown>[]>;
export type Repository = ReturnType<typeof createRepository>;

const TABLES = [
	`create table if not exists notes (
		id text primary key,
		type text not null check (type in ('doc', 'canvas', 'interest')),
		title text not null,
		published boolean not null default false,
		format text not null default 'md' check (format in ('md', 'mdx')),
		body text not null default '',
		items jsonb not null default '[]',
		created_at timestamptz not null,
		updated_at timestamptz not null
	)`,
	`create table if not exists links (
		a text not null references notes (id) on delete cascade,
		b text not null references notes (id) on delete cascade,
		primary key (a, b),
		check (a <> b)
	)`,
	'create index if not exists links_b on links (b)',
	`create table if not exists files (
		id uuid primary key,
		name text not null,
		type text not null,
		size bigint not null
	)`,
	`create table if not exists visits (
		day date not null,
		path text not null,
		visitor text not null,
		country text not null,
		referrer text not null,
		device text not null,
		browser text not null,
		primary key (day, path, visitor)
	)`
];

const SUMMARY = 'id, type, title, published, created_at as "createdAt", updated_at as "updatedAt"';

const NOTE_PATH = '/notes/';

export function createRepository(query: Query) {
	async function countBy(column: 'referrer' | 'country' | 'device' | 'browser', from: string, to: string): Promise<NamedCount[]> {
		const rows = await query(
			`select ${column} as name, count(distinct visitor)::int as visitors from visits
			where day between $1 and $2 and ${column} <> '' group by 1 order by 2 desc, 1 limit 10`,
			[from, to]
		);
		return rows.map((row) => ({ name: String(row.name), visitors: Number(row.visitors) }));
	}

	return {
		async prepare() {
			for (const table of TABLES) await query(table);
		},

		async loadGarden(): Promise<Garden> {
			const [notes, links] = await Promise.all([
				query(`select ${SUMMARY} from notes order by updated_at desc, created_at desc, id`),
				query('select a, b from links order by a, b')
			]);
			return {
				notes: notes.map(readSummary).filter((note): note is NoteSummary => note !== null),
				links: links.map((row) => ({ a: String(row.a), b: String(row.b) }))
			};
		},

		async getNote(id: string): Promise<Note | null> {
			const [row] = await query(`select ${SUMMARY}, format, body, items from notes where id = $1`, [id]);
			return row ? readNote(row) : null;
		},

		async saveNote(note: Note) {
			const { format, body, items } = note.type === 'canvas' ? { format: 'md', body: '', items: note.items } : { ...note, items: [] };
			await query(
				`insert into notes (id, type, title, published, format, body, items, created_at, updated_at)
				values ($1, $2, $3, $4, $5, $6, $7::jsonb, $8, $9)
				on conflict (id) do update set title = excluded.title, published = excluded.published,
					format = excluded.format, body = excluded.body, items = excluded.items, updated_at = excluded.updated_at`,
				[note.id, note.type, note.title, note.published, format, body, JSON.stringify(items), note.createdAt, note.updatedAt]
			);
		},

		async deleteNote(id: string) {
			await query('delete from notes where id = $1', [id]);
		},

		async addLink({ a, b }: GardenLink) {
			await query('insert into links (a, b) values ($1, $2) on conflict do nothing', [a, b]);
		},

		async removeLink({ a, b }: GardenLink) {
			await query('delete from links where a = $1 and b = $2', [a, b]);
		},

		async saveFile({ id, name, type, size }: GardenFile) {
			await query('insert into files (id, name, type, size) values ($1, $2, $3, $4)', [id, name, type, size]);
		},

		async getFile(id: string): Promise<GardenFile | null> {
			const [row] = await query('select id, name, type, size from files where id = $1', [id]);
			return row ? { id: String(row.id), name: String(row.name), type: String(row.type), size: Number(row.size) } : null;
		},

		async isFilePublic(id: string): Promise<boolean> {
			const rows = await query(
				`select 1 from notes where published and (strpos(body, $1) > 0 or strpos(items::text, $1) > 0) limit 1`,
				[`file:${id}`]
			);
			return rows.length > 0;
		},

		/** One person opening one page counts once a day. */
		async saveVisit(path: string, day: string, { id, country, referrer, device, browser }: Visitor) {
			await query(
				`insert into visits (day, path, visitor, country, referrer, device, browser) values ($1, $2, $3, $4, $5, $6, $7)
				on conflict (day, path, visitor) do nothing`,
				[day, path, id, country, referrer, device, browser]
			);
		},

		async loadViewCounts(): Promise<Record<string, number>> {
			const rows = await query('select path, count(*)::int as views from visits where starts_with(path, $1) group by path', [NOTE_PATH]);
			return Object.fromEntries(rows.map((row) => [String(row.path).slice(NOTE_PATH.length), Number(row.views)]));
		},

		async loadStats(from: string, to: string): Promise<Stats> {
			const [days, notes, referrers, countries, devices, browsers] = await Promise.all([
				query('select day::text as day, count(distinct visitor)::int as visitors, count(*)::int as views from visits where day between $1 and $2 group by day', [from, to]),
				query(
					`select notes.id, notes.title, count(*) filter (where day between $1 and $2)::int as views, count(*)::int as total
					from visits join notes on visits.path = $3 || notes.id and notes.type <> 'interest'
					group by notes.id, notes.title order by views desc, total desc, notes.title`,
					[from, to, NOTE_PATH]
				),
				countBy('referrer', from, to),
				countBy('country', from, to),
				countBy('device', from, to),
				countBy('browser', from, to)
			]);
			const counted = fillDays(from, to, days.map((row) => ({ day: String(row.day), visitors: Number(row.visitors), views: Number(row.views) })));
			return {
				// A visitor's id changes every day, so this is the sum of each day's visitors.
				visitors: counted.reduce((sum, item) => sum + item.visitors, 0),
				views: counted.reduce((sum, item) => sum + item.views, 0),
				days: counted,
				notes: notes.map((row) => ({ id: String(row.id), title: String(row.title), views: Number(row.views), total: Number(row.total) })),
				referrers,
				countries,
				devices,
				browsers
			};
		}
	};
}
