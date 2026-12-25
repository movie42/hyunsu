'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { saveNote, seeAsOwner, seeAsVisitor } from '@/lib/garden/api';
import { createNote } from './createNote';
import { getNoteHref } from './noteText';
import styles from './GardenHeader.module.css';

interface OwnerActionsProps {
	isVisitorView: boolean;
}

export function OwnerActions({ isVisitorView }: OwnerActionsProps) {
	const router = useRouter();
	const [hasFailed, setHasFailed] = useState(false);

	async function handleCreate(type: 'doc' | 'canvas') {
		const note = createNote(type);
		try {
			await saveNote(note);
			router.push(getNoteHref(note.id));
		} catch (error) {
			console.error(error);
			setHasFailed(true);
		}
	}

	async function handleViewChange() {
		await (isVisitorView ? seeAsOwner() : seeAsVisitor());
		router.refresh();
	}

	return (
		<div className={styles.actions}>
			{hasFailed ? <span role="alert">노트를 만들지 못했어요.</span> : null}
			{isVisitorView ? null : (
				<>
					<button type="button" onClick={() => handleCreate('doc')}>새 글 노트</button>
					<button type="button" onClick={() => handleCreate('canvas')}>새 캔버스 노트</button>
				</>
			)}
			<button type="button" className={styles.quiet} onClick={handleViewChange}>{isVisitorView ? '편집으로 돌아가기' : '방문자로 보기'}</button>
		</div>
	);
}
