'use client';

import Link from 'next/link';
import { useId, useState } from 'react';
import { getLinkedNotes, rankInterests } from '@/lib/garden/links';
import type { Garden, NoteSummary } from '@/lib/garden/types';
import { getHref, getTitle, TYPE_NAMES } from './noteText';
import styles from './TieField.module.css';

interface TieFieldProps {
	garden: Garden;
	noteId: string;
	canEdit: boolean;
	/** An interest lists its notes below, so it does not repeat them here. */
	isLinkedShown: boolean;
	onTie: (note: NoteSummary) => void;
	onTieNew: (title: string) => void;
	onUntie: (note: NoteSummary) => void;
}

const SHOWN = 7;

export function TieField({ garden, noteId, canEdit, isLinkedShown, onTie, onTieNew, onUntie }: TieFieldProps) {
	const listId = useId();
	const [text, setText] = useState('');
	const [isOpen, setIsOpen] = useState(false);
	const [current, setCurrent] = useState(0);
	const linked = getLinkedNotes(garden, noteId);
	const words = text.trim().toLowerCase();

	const usedIds = new Set([noteId, ...linked.map((note) => note.id)]);
	const interests = rankInterests(garden).map(({ interest, weight }) => ({ note: interest, detail: `글 ${weight}개` }));
	const others = words ? garden.notes.filter((note) => note.type !== 'interest' && note.title.trim()).map((note) => ({ note, detail: TYPE_NAMES[note.type] })) : [];
	const matches = [...interests, ...others].filter(({ note }) => !usedIds.has(note.id) && note.title.toLowerCase().includes(words)).slice(0, SHOWN);
	const isNew = words !== '' && !garden.notes.some((note) => note.title.trim().toLowerCase() === words);
	const options = [
		...matches.map(({ note, detail }) => ({ id: note.id, title: getTitle(note), detail, choose: () => onTie(note) })),
		...(isNew ? [{ id: 'new', title: text.trim(), detail: '새 태그로 만들기', choose: () => onTieNew(text.trim()) }] : [])
	];

	function choose(index: number) {
		options[index]?.choose();
		setText('');
		setCurrent(0);
	}

	function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
		if (event.nativeEvent.isComposing) return;
		if (event.key === 'Enter') {
			event.preventDefault();
			choose(current);
		} else if (event.key === 'Escape') {
			setIsOpen(false);
		} else if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && options.length > 0) {
			event.preventDefault();
			setIsOpen(true);
			setCurrent((current + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length);
		}
	}

	return (
		<div className={styles.ties}>
			{(isLinkedShown ? linked : []).map((note) => (
				<span key={note.id} className={note.type === 'interest' ? styles.interest : styles.tie}>
					<Link href={getHref(note)}>{getTitle(note)}</Link>
					{canEdit ? <button type="button" onClick={() => onUntie(note)} aria-label={`${getTitle(note)} 연결 끊기`}>×</button> : null}
				</span>
			))}
			{canEdit ? (
				<div className={styles.field}>
					<input
						role="combobox"
						aria-expanded={isOpen && options.length > 0}
						aria-controls={listId}
						aria-activedescendant={isOpen && options[current] ? `${listId}-${current}` : undefined}
						aria-label="태그나 노트 잇기"
						placeholder="+ 태그나 노트 잇기"
						autoComplete="off"
						value={text}
						onChange={(event) => {
							setText(event.target.value);
							setCurrent(0);
							setIsOpen(true);
						}}
						onFocus={() => setIsOpen(true)}
						onBlur={() => setIsOpen(false)}
						onKeyDown={handleKeyDown}
					/>
					{isOpen && options.length > 0 ? (
						<ul className={styles.options} id={listId} role="listbox" onPointerDown={(event) => event.preventDefault()}>
							{options.map((option, index) => (
								<li key={option.id} id={`${listId}-${index}`} role="option" aria-selected={index === current} onClick={() => choose(index)}>
									{option.title} <small>{option.detail}</small>
								</li>
							))}
						</ul>
					) : null}
				</div>
			) : null}
		</div>
	);
}
