import type { Garden, GardenLink, NoteSummary } from './types';

const isSameLink = (one: GardenLink, other: GardenLink) => one.a === other.a && one.b === other.b;

/** The two ends are stored in a fixed order, so one pair of notes has one link. */
export function toLink(first: string, second: string): GardenLink | null {
	if (first === second) return null;
	return first < second ? { a: first, b: second } : { a: second, b: first };
}

export function addLink(links: GardenLink[], link: GardenLink): GardenLink[] {
	return links.some((item) => isSameLink(item, link)) ? links : [...links, link];
}

export function removeLink(links: GardenLink[], link: GardenLink): GardenLink[] {
	return links.filter((item) => !isSameLink(item, link));
}

export function getLinkedNotes(garden: Garden, noteId: string): NoteSummary[] {
	const linkedIds = new Set(garden.links.flatMap(({ a, b }) => (a === noteId ? [b] : b === noteId ? [a] : [])));
	const linked = garden.notes.filter((note) => linkedIds.has(note.id));
	return [...linked.filter((note) => note.type === 'interest'), ...linked.filter((note) => note.type !== 'interest')];
}

export function countLinks(links: GardenLink[]): Map<string, number> {
	const counts = new Map<string, number>();
	for (const id of links.flatMap(({ a, b }) => [a, b])) counts.set(id, (counts.get(id) ?? 0) + 1);
	return counts;
}

export function rankInterests(garden: Garden): { interest: NoteSummary; weight: number }[] {
	return garden.notes
		.filter((note) => note.type === 'interest')
		.map((interest) => ({ interest, weight: getLinkedNotes(garden, interest.id).filter((note) => note.type !== 'interest').length }))
		.sort((one, other) => other.weight - one.weight || one.interest.title.localeCompare(other.interest.title));
}

/** Notes one step further: they share something with this note but are not linked to it. */
export function getRelatedGroups(garden: Garden, noteId: string): { through: NoteSummary; notes: NoteSummary[] }[] {
	const direct = getLinkedNotes(garden, noteId);
	const directIds = new Set([noteId, ...direct.map((note) => note.id)]);
	return direct
		.map((through) => ({
			through,
			notes: getLinkedNotes(garden, through.id).filter((note) => note.type !== 'interest' && !directIds.has(note.id))
		}))
		.filter((group) => group.notes.length > 0);
}

export function toPublicGarden({ notes, links }: Garden): Garden {
	const publishedIds = new Set(notes.filter((note) => note.published).map((note) => note.id));
	const usedIds = new Set(links.flatMap(({ a, b }) => (publishedIds.has(a) ? [b] : publishedIds.has(b) ? [a] : [])));
	const visible = notes.filter((note) => note.published || (note.type === 'interest' && usedIds.has(note.id)));
	const visibleIds = new Set(visible.map((note) => note.id));
	return { notes: visible, links: links.filter(({ a, b }) => visibleIds.has(a) && visibleIds.has(b)) };
}

const byTitle = (one: NoteSummary, other: NoteSummary) => one.title.localeCompare(other.title, 'ko');

/** Tags that have notes, the fullest first. */
export function getTags(garden: Garden): { tag: NoteSummary; notes: NoteSummary[] }[] {
	return garden.notes
		.filter((note) => note.type === 'interest')
		.map((tag) => ({ tag, notes: getLinkedNotes(garden, tag.id).filter((note) => note.type !== 'interest').sort(byTitle) }))
		.filter(({ notes }) => notes.length > 0)
		.sort((one, other) => other.notes.length - one.notes.length || byTitle(one.tag, other.tag));
}

/** The notes of one tag, or with null every note, those of the fullest tag first. */
export function getTagNotes(garden: Garden, tagId: string | null): NoteSummary[] {
	const tags = getTags(garden);
	if (tagId !== null) return tags.find(({ tag }) => tag.id === tagId)?.notes ?? [];
	return [...new Set([...tags.flatMap(({ notes }) => notes), ...garden.notes.filter((note) => note.type !== 'interest').sort(byTitle)])];
}
