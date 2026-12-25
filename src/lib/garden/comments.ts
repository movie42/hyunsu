import type { NoteSummary } from './types';

/** Discussions made before the garden are titled with the old address of the post. */
const OLD_THREADS = new Map(
	['programming/nest', 'programming/refactoring', 'etc/sale-chair', 'programming/external', 'programming/orm-with-database', 'programming/2023yearreview'].map((address) => [
		address.split('/')[1],
		`posts/${address}`
	])
);

export interface Thread {
	/** Title of the GitHub discussion that holds the comments. */
	term: string;
	/** Old discussions carry no exact mark, so Giscus can only search for their title. */
	isExact: boolean;
}

/** Where the comments of a note live. A private note has none: its discussion would be public. */
export function getThread({ id, type, published }: Pick<NoteSummary, 'id' | 'type' | 'published'>): Thread | null {
	if (!published || type === 'interest') return null;
	const oldTerm = OLD_THREADS.get(id);
	return oldTerm ? { term: oldTerm, isExact: false } : { term: `notes/${id}`, isExact: true };
}
