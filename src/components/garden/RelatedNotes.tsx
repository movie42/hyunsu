import Link from 'next/link';
import type { ReactNode } from 'react';
import { getRelatedGroups } from '@/lib/garden/links';
import type { Garden } from '@/lib/garden/types';
import { getHref, getTitle } from './noteText';
import { NoteRow } from './NoteRow';
import styles from './RelatedNotes.module.css';

const SHOWN = 6;

interface RelatedNotesProps {
	garden: Garden;
	noteId: string;
	canEdit: boolean;
	children?: ReactNode;
}

export function RelatedNotes({ garden, noteId, canEdit, children }: RelatedNotesProps) {
	const groups = getRelatedGroups(garden, noteId);
	return (
		<aside className={styles.related}>
			<h2>함께 볼 노트</h2>
			{groups.map(({ through, notes }) => (
				<section key={through.id}>
					<p>{getTitle(through)}에 함께 이어진 노트</p>
					{notes.slice(0, SHOWN).map((note) => <NoteRow key={note.id} note={note} />)}
					{notes.length > SHOWN ? <Link className={styles.more} href={getHref(through)}>{notes.length - SHOWN}개 더 보기</Link> : null}
				</section>
			))}
			{groups.length === 0 ? <p>{canEdit ? '제목 아래에서 태그를 이으면 같은 태그의 노트가 여기 모여요.' : '아직 함께 볼 노트가 없어요.'}</p> : null}
			{children}
		</aside>
	);
}
