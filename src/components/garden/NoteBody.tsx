'use client';

import { type ReactNode, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { insertSources } from '@/lib/garden/layout';
import type { TextNote } from '@/lib/garden/types';
import { readTransfer } from './readTransfer';
import type { SourceIntake } from './useSourceIntake';
import styles from './NoteBody.module.css';

interface NoteBodyProps {
	note: TextNote;
	body: ReactNode;
	canEdit: boolean;
	intake: SourceIntake;
	onChange: (update: (body: string) => string) => void;
	onSave: () => Promise<void>;
}

function handleCodeCopy(event: React.MouseEvent) {
	const block = event.target instanceof Element ? event.target.closest('pre') : null;
	if (block) void navigator.clipboard.writeText(block.textContent ?? '');
}

export function NoteBody({ note, body, canEdit, intake, onChange, onSave }: NoteBodyProps) {
	const router = useRouter();
	const fieldRef = useRef<HTMLTextAreaElement>(null);
	const fileRef = useRef<HTMLInputElement>(null);
	const [isEditing, setIsEditing] = useState(false);
	const [isFinishing, startFinishing] = useTransition();

	function insert(sources: string[]) {
		const field = fieldRef.current;
		if (!field || sources.length === 0) return;
		const next = insertSources(field.value, field.selectionStart, field.selectionEnd, sources);
		onChange(() => next.text);
		requestAnimationFrame(() => field.setSelectionRange(next.caret, next.caret));
	}

	async function insertFiles(files: File[]) {
		insert((await intake.upload(files)).map((item) => item.source));
	}

	function insertAddresses(addresses: string[]) {
		insert(addresses);
		for (const address of addresses) {
			void intake.copyAddress(address).then(({ source }) => {
				if (source !== address) onChange((text) => text.replace(address, source));
			});
		}
	}

	function handleTransfer(event: React.SyntheticEvent, transfer: DataTransfer) {
		const { files, addresses } = readTransfer(transfer);
		if (files.length === 0 && addresses.length === 0) return;
		event.preventDefault();
		if (files.length > 0) void insertFiles(files);
		else insertAddresses(addresses);
	}

	function handleFinish() {
		startFinishing(async () => {
			await onSave();
			// The written text and its rendered page change places together.
			startFinishing(() => {
				setIsEditing(false);
				router.refresh();
			});
		});
	}

	if (isEditing) {
		return (
			<div className={styles.body}>
				<div className={styles.tools}>
					<button type="button" onClick={handleFinish} disabled={isFinishing}>다 썼어요</button>
					<button type="button" onClick={() => fileRef.current?.click()}>파일 넣기</button>
				</div>
				<input
					ref={fileRef}
					type="file"
					multiple
					hidden
					onChange={(event) => {
						void insertFiles([...(event.target.files ?? [])]);
						event.target.value = '';
					}}
				/>
				<textarea
					ref={fieldRef}
					className={styles.write}
					aria-label="본문"
					placeholder="쓰고 싶은 만큼만 쓰세요. 이미지, 링크, 파일도 붙여넣을 수 있어요."
					value={note.body}
					autoFocus
					onChange={(event) => onChange(() => event.target.value)}
					onPaste={(event) => handleTransfer(event, event.clipboardData)}
					onDrop={(event) => handleTransfer(event, event.dataTransfer)}
				/>
			</div>
		);
	}

	const emptyText = note.type === 'interest' ? '이 태그에 대한 생각을 적어 둘 수 있어요.' : '아직 쓴 글이 없어요.';
	return (
		<div className={styles.body}>
			{canEdit ? (
				<div className={styles.tools}>
					<button type="button" onClick={() => setIsEditing(true)}>{note.body ? '고쳐 쓰기' : '쓰기'}</button>
				</div>
			) : null}
			{note.body && body ? (
				<div className={`post-content ${note.format === 'md' ? styles.lines : ''}`} onClick={handleCodeCopy}>{body}</div>
			) : canEdit ? <p className={styles.empty}>{emptyText}</p> : null}
		</div>
	);
}
