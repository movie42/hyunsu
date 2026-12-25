'use client';

import Link from 'next/link';
import { useState } from 'react';
import { getLinkedNotes, getTagNotes } from '@/lib/garden/links';
import type { Garden } from '@/lib/garden/types';
import { NoteRow } from './NoteRow';
import { getNoteHref, getTitle } from './noteText';
import { TagSidebar } from './TagSidebar';
import styles from './GardenHome.module.css';

interface GardenHomeProps {
	garden: Garden;
	canEdit: boolean;
	tagId: string | null;
}

export function GardenHome({ garden, canEdit, tagId }: GardenHomeProps) {
	const [search, setSearch] = useState('');
	const words = search.trim().toLowerCase();
	const tag = garden.notes.find((note) => note.id === tagId);
	const found = garden.notes.filter(
		(note) =>
			note.type !== 'interest' &&
			[note, ...getLinkedNotes(garden, note.id).filter((linked) => linked.type === 'interest')].some(({ title }) => title.toLowerCase().includes(words))
	);
	const shown = words ? found : getTagNotes(garden, tagId);

	return (
		<div className={styles.home}>
			<TagSidebar garden={garden} tagId={tagId} />
			<main>
				<div className={styles.head}>
					<h1>{words ? '찾은 글' : tag ? getTitle(tag) : '전체'}</h1>
					{canEdit && tag && !words ? <Link href={getNoteHref(tag.id)}>태그 고치기</Link> : null}
					<input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="제목이나 태그로 찾기" aria-label="제목이나 태그로 찾기" />
				</div>
				{shown.map((note) => <NoteRow key={note.id} note={note} />)}
				{shown.length === 0 ? <p className={styles.empty}>{words ? '찾는 글이 없어요.' : '아직 글이 없어요.'}</p> : null}
			</main>
		</div>
	);
}
