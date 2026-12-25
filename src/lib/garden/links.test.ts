import { describe, expect, test } from 'bun:test';
import { addLink, getTagNotes, getTags, getLinkedNotes, getRelatedGroups, rankInterests, removeLink, toLink, toPublicGarden } from './links';
import type { Garden, NoteSummary } from './types';

const at = '2026-12-25T00:00:00.000Z';
const note = (id: string, type: NoteSummary['type'], published = true): NoteSummary => ({ id, type, title: id, published, createdAt: at, updatedAt: at });
const doc = (id: string, published = true) => note(id, 'doc', published);
const interest = (id: string, published = false) => note(id, 'interest', published);

const garden: Garden = {
	notes: [doc('one'), doc('two'), doc('three'), interest('failure'), interest('memo')],
	links: [
		{ a: 'failure', b: 'one' },
		{ a: 'failure', b: 'two' },
		{ a: 'memo', b: 'three' },
		{ a: 'one', b: 'two' }
	]
};

describe('links', () => {
	test('a link is the same whichever note it starts from', () => {
		expect(toLink('two', 'one')).toEqual({ a: 'one', b: 'two' });
		expect(toLink('one', 'two')).toEqual({ a: 'one', b: 'two' });
	});
	test('a note cannot link to itself', () => {
		expect(toLink('one', 'one')).toBeNull();
		expect(toLink('one', 'two')).not.toBeNull();
	});
	test('adding an existing link keeps one', () => {
		expect(addLink([{ a: 'x', b: 'y' }], { a: 'x', b: 'z' })).toHaveLength(2);
		expect(addLink([{ a: 'x', b: 'y' }], { a: 'x', b: 'y' })).toHaveLength(1);
	});
	test('removing a link leaves the others', () => {
		expect(removeLink(garden.links, { a: 'one', b: 'two' })).toHaveLength(3);
	});
	test('linked notes list interests first', () => {
		expect(getLinkedNotes(garden, 'one').map((note) => note.id)).toEqual(['failure', 'two']);
	});
	test('weight is the number of links', () => {
		expect(rankInterests(garden).map(({ interest, weight }) => [interest.id, weight])).toEqual([
			['failure', 2],
			['memo', 1]
		]);
	});
	test('related notes share an interest and are not linked directly', () => {
		const withFour = { ...garden, notes: [...garden.notes, doc('four')], links: [...garden.links, { a: 'failure', b: 'four' }] };
		expect(getRelatedGroups(withFour, 'one').map((group) => [group.through.id, group.notes.map((note) => note.id)])).toEqual([
			['failure', ['four']]
		]);
	});
	test('visitors see published notes and only the interests those notes use', () => {
		const mixed: Garden = {
			notes: [doc('open'), doc('secret', false), interest('shared'), interest('hidden')],
			links: [
				{ a: 'open', b: 'shared' },
				{ a: 'secret', b: 'shared' },
				{ a: 'hidden', b: 'secret' },
				{ a: 'open', b: 'secret' }
			]
		};
		const visible = toPublicGarden(mixed);
		expect(visible.notes.map((item) => item.id)).toEqual(['open', 'shared']);
		expect(visible.links).toEqual([{ a: 'open', b: 'shared' }]);
	});
	test('tags in use are listed by their number of notes, and their notes never by date', () => {
		const late = { ...doc('a-late'), createdAt: '2030-01-01T00:00:00.000Z' };
		const mixed: Garden = {
			notes: [doc('z-early'), late, doc('alone'), interest('css'), interest('js'), interest('empty')],
			links: [{ a: 'a-late', b: 'js' }, { a: 'js', b: 'z-early' }, { a: 'css', b: 'z-early' }]
		};
		const ids = (tagId: string | null) => getTagNotes(mixed, tagId).map((item) => item.id);
		expect(getTags(mixed).map(({ tag, notes }) => [tag.id, notes.map((item) => item.id)])).toEqual([['js', ['a-late', 'z-early']], ['css', ['z-early']]]);
		expect(ids('css')).toEqual(['z-early']);
		expect(ids(null)).toEqual(['a-late', 'z-early', 'alone']);
		expect(ids('missing')).toEqual([]);
	});
});
