import { mkdir } from 'node:fs/promises';
import { Pool } from 'pg';
import { createRepository, type Query, type Repository } from './repository';

async function connect(): Promise<Query> {
	if (process.env.DATABASE_URL) {
		const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 3 });
		return async (text, values) => (await pool.query<Record<string, unknown>>(text, values)).rows;
	}
	if (process.env.NODE_ENV === 'production') throw new Error('DATABASE_URL is missing');

	const { PGlite } = await import('@electric-sql/pglite');
	await mkdir('.garden', { recursive: true });
	const database = await PGlite.create('.garden/database');
	return async (text, values) => (await database.query<Record<string, unknown>>(text, values)).rows;
}

// The local database allows one connection, and the dev server reloads this module on every edit.
const shared = globalThis as typeof globalThis & { gardenQuery?: Promise<Query> };
let repository: Promise<Repository> | undefined;

async function open(): Promise<Repository> {
	shared.gardenQuery ??= connect();
	const opened = createRepository(await shared.gardenQuery);
	await opened.prepare();
	return opened;
}

export function getRepository(): Promise<Repository> {
	repository ??= open().catch((error: unknown) => {
		repository = undefined;
		shared.gardenQuery = undefined;
		throw error;
	});
	return repository;
}
