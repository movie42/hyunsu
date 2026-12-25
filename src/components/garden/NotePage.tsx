'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type ReactNode, useEffect, useState } from 'react';
import { type SaveStatus, useNoteDraft } from '@/hooks/useNoteDraft';
import { deleteLink, deleteNote, saveLink, saveNote } from '@/lib/garden/api';
import { addLink, getLinkedNotes, getTagNotes, removeLink, toLink } from '@/lib/garden/links';
import type { CanvasItem, Garden, GardenFile, Note, NoteSummary } from '@/lib/garden/types';
import { getThread } from '@/lib/garden/comments';
import { CanvasSheet } from './CanvasSheet';
import { Comments } from './Comments';
import { createNote } from './createNote';
import { NoteBody } from './NoteBody';
import { NoteRow } from './NoteRow';
import { getDate, getTitle } from './noteText';
import { RelatedNotes } from './RelatedNotes';
import { TieField } from './TieField';
import { useSourceIntake } from './useSourceIntake';
import styles from './NotePage.module.css';

interface NotePageProps {
	note: Note;
	garden: Garden;
	canEdit: boolean;
	files: GardenFile[];
	views: number | null;
	body: ReactNode;
}

interface Notice {
	message: string;
	undo?: () => void;
}

const STATUS_NAMES: Record<SaveStatus, string> = { saved: '저장됨', saving: '저장 중', failed: '저장하지 못해 다시 시도하고 있어요' };

export function NotePage({ note, garden: initialGarden, canEdit, files, views, body }: NotePageProps) {
	const router = useRouter();
	const { draft, status, change, flush, discard } = useNoteDraft(note);
	const [garden, setGarden] = useState(initialGarden);
	const [notice, setNotice] = useState<Notice | null>(null);
	const [isDeleting, setIsDeleting] = useState(false);
	const intake = useSourceIntake(files, (message) => setNotice({ message }));

	useEffect(() => {
		if (!notice) return;
		const timer = setTimeout(() => setNotice(null), 7000);
		return () => clearTimeout(timer);
	}, [notice]);


	const thread = getThread(draft);
	const comments = thread ? <Comments {...thread} /> : null;

	const changeItems = (update: (items: CanvasItem[]) => CanvasItem[]) =>
		change((current) => (current.type === 'canvas' ? { ...current, items: update(current.items) } : current));

	async function save(work: () => Promise<unknown>) {
		try {
			await work();
			router.refresh();
		} catch (error) {
			console.error(error);
			setNotice({ message: '저장하지 못했어요. 새로 고친 뒤 다시 해 주세요.' });
		}
	}

	function handleTie(other: NoteSummary, isNew = false) {
		const link = toLink(note.id, other.id);
		if (!link) return;
		setGarden((current) => ({ notes: isNew ? [...current.notes, other] : current.notes, links: addLink(current.links, link) }));
		void save(() => saveLink(link));
	}

	function handleTieNew(title: string) {
		const interest = createNote('interest', title);
		const link = toLink(note.id, interest.id);
		if (!link) return;
		setGarden((current) => ({ notes: [...current.notes, interest], links: addLink(current.links, link) }));
		void save(async () => {
			await saveNote(interest);
			await saveLink(link);
		});
	}

	function handleUntie(other: NoteSummary) {
		const link = toLink(note.id, other.id);
		if (!link) return;
		setGarden((current) => ({ ...current, links: removeLink(current.links, link) }));
		void save(() => deleteLink(link));
		setNotice({ message: '연결을 끊었어요.', undo: () => handleTie(other) });
	}

	function handleRemoveItem(item: CanvasItem) {
		changeItems((items) => items.filter(({ id }) => id !== item.id));
		setNotice({ message: '지웠어요.', undo: () => changeItems((items) => [...items, item]) });
	}

	function handlePublish() {
		const hasTag = draft.type === 'interest' || getLinkedNotes(garden, note.id).some((linked) => linked.type === 'interest');
		if (!draft.published && !hasTag) {
			setNotice({ message: '먼저 제목 아래에서 태그를 붙여 주세요.' });
			return;
		}
		change((current) => ({ ...current, published: !current.published }));
		void flush();
	}

	async function handleDelete() {
		await discard();
		try {
			await deleteNote(note.id);
			router.push('/');
			router.refresh();
		} catch (error) {
			console.error(error);
			setNotice({ message: '노트를 지우지 못했어요.' });
		}
	}

	return (
		<div className={styles.page} data-type={draft.type}>
			<main className={styles.main}>
				<div className={styles.head}>
					{canEdit ? (
						<textarea
							className={styles.title}
							aria-label="제목"
							placeholder="제목"
							rows={1}
							maxLength={300}
							autoFocus={!note.title}
							value={draft.title}
							onChange={(event) => {
								const title = event.target.value.replaceAll('\n', '');
								change((current) => ({ ...current, title }));
							}}
							onKeyDown={(event) => {
								if (event.key === 'Enter' && !event.nativeEvent.isComposing) event.currentTarget.blur();
							}}
						/>
					) : <h1 className={styles.title}>{getTitle(draft)}</h1>}
					<p className={styles.details}>
						{draft.type === 'interest' ? null : <span>{getDate(draft.createdAt)}</span>}
						{views === null ? null : <span>조회 {views.toLocaleString('ko-KR')}</span>}
						<Link href={`/graph?note=${encodeURIComponent(note.id)}`}>그래프에서 보기</Link>
						{canEdit ? (
							<>
								<button type="button" onClick={handlePublish}>{draft.published ? '비공개로 바꾸기' : '공개하기'}</button>
								{isDeleting ? (
									<>
										<strong>되돌릴 수 없어요. 지울까요?</strong>
										<button type="button" onClick={handleDelete}>지우기</button>
										<button type="button" onClick={() => setIsDeleting(false)}>그만두기</button>
									</>
								) : <button type="button" onClick={() => setIsDeleting(true)}>지우기</button>}
								<span role="status">{draft.published ? '공개' : '비공개'}, {STATUS_NAMES[status]}{intake.uploading > 0 ? `, 파일 ${intake.uploading}개 올리는 중` : ''}</span>
							</>
						) : null}
					</p>
					<TieField garden={garden} noteId={note.id} isLinkedShown={draft.type !== 'interest'} canEdit={canEdit} onTie={handleTie} onTieNew={handleTieNew} onUntie={handleUntie} />
				</div>
				{draft.type === 'canvas' ? (
					<CanvasSheet items={draft.items} canEdit={canEdit} intake={intake} onChange={changeItems} onRemove={handleRemoveItem} />
				) : (
					<div className={styles.text}>
						<NoteBody
							note={draft}
							body={body}
							canEdit={canEdit}
							intake={intake}
							onChange={(update) => change((current) => (current.type === 'canvas' ? current : { ...current, body: update(current.body) }))}
							onSave={flush}
						/>
						{draft.type === 'interest' ? (
							<section className={styles.gathered}>
								{getTagNotes(garden, note.id).map((linked) => <NoteRow key={linked.id} note={linked} />)}
							</section>
						) : null}
						{comments}
					</div>
				)}
			</main>
			{draft.type === 'interest' ? null : (
				<RelatedNotes garden={garden} noteId={note.id} canEdit={canEdit}>
					{draft.type === 'canvas' ? comments : null}
				</RelatedNotes>
			)}
			{notice ? (
				<div className={styles.notice} role="status">
					{notice.message}
					{notice.undo ? (
						<button
							type="button"
							onClick={() => {
								setNotice(null);
								notice.undo?.();
							}}
						>
							되돌리기
						</button>
					) : null}
				</div>
			) : null}
		</div>
	);
}
