import Link from 'next/link';
import type { NoteSummary } from '@/lib/garden/types';
import { getDate, getHref, getTitle } from './noteText';
import styles from './NoteRow.module.css';

export function NoteRow({ note }: { note: NoteSummary }) {
	const isInterest = note.type === 'interest';
	return (
		<Link className={styles.row} href={getHref(note)}>
			<strong>{getTitle(note)}</strong>
			{isInterest ? null : <small>{getDate(note.createdAt)}{note.published ? null : ', 비공개'}</small>}
		</Link>
	);
}
