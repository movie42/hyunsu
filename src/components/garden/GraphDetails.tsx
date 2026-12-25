'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { saveLink, saveNote } from '@/lib/garden/api';
import { countLinks, getLinkedNotes, toLink } from '@/lib/garden/links';
import type { Garden, NoteSummary } from '@/lib/garden/types';
import { createNote } from './createNote';
import { InterestRanking } from './InterestRanking';
import { NoteRow } from './NoteRow';
import { getHref, getNoteHref, getTitle } from './noteText';
import styles from './GraphDetails.module.css';

const SHOWN = 8;

interface GraphDetailsProps {
	garden: Garden;
	canEdit: boolean;
	note: NoteSummary | null;
	onClose: () => void;
}

export function GraphDetails({ garden, canEdit, note, onClose }: GraphDetailsProps) {
	const router = useRouter();
	const [hasFailed, setHasFailed] = useState(false);

	async function handleContinue(from: NoteSummary, type: 'doc' | 'canvas') {
		const created = createNote(type);
		const link = toLink(from.id, created.id);
		try {
			await saveNote(created);
			if (link) await saveLink(link);
			router.push(getNoteHref(created.id));
		} catch (error) {
			console.error(error);
			setHasFailed(true);
		}
	}

	if (!note && !canEdit) {
		return (
			<aside className={styles.details}>
				<p>점을 누르면 이어진 글이 나와요.</p>
			</aside>
		);
	}

	if (!note) {
		const counts = countLinks(garden.links);
		const alone = garden.notes.filter((item) => item.type !== 'interest' && !counts.has(item.id));
		return (
			<aside className={styles.details}>
				<h2>자주 돌아오는 태그</h2>
				<InterestRanking garden={garden} />
				{alone.length > 0 ? (
					<section>
						<h2>아직 혼자 있는 노트 {alone.length}개</h2>
						{alone.slice(0, SHOWN).map((item) => <NoteRow key={item.id} note={item} />)}
					</section>
				) : null}
			</aside>
		);
	}

	const linked = getLinkedNotes(garden, note.id);
	return (
		<aside className={styles.details}>
			<button type="button" onClick={onClose}>전체 보기</button>
			<h2 className={styles.title}>{getTitle(note)}</h2>
			<p>연결 {linked.length}개</p>
			<div className={styles.actions}>
				<Link href={getHref(note)}>열기</Link>
				{canEdit ? (
					<>
						<button type="button" onClick={() => handleContinue(note, 'doc')}>이어서 글 쓰기</button>
						<button type="button" onClick={() => handleContinue(note, 'canvas')}>이어서 캔버스 만들기</button>
					</>
				) : null}
			</div>
			{hasFailed ? <p role="alert">노트를 만들지 못했어요.</p> : null}
			{linked.map((item) => <NoteRow key={item.id} note={item} />)}
			{linked.length === 0 ? <p>아직 이어진 것이 없어요.</p> : null}
		</aside>
	);
}
