import Link from 'next/link';
import { getTagNotes, getTags } from '@/lib/garden/links';
import type { Garden } from '@/lib/garden/types';
import { getTagHref, getTitle } from './noteText';
import styles from './TagSidebar.module.css';

interface TagSidebarProps {
	garden: Garden;
	tagId: string | null;
}

/** Tags shared by several notes come first. Those of a single note stay folded. */
export function TagSidebar({ garden, tagId }: TagSidebarProps) {
	const tags = getTags(garden);
	const single = tags.filter(({ notes }) => notes.length === 1);
	const renderTags = (shown: typeof tags) =>
		shown.map(({ tag, notes }) => (
			<li key={tag.id}>
				<Link href={getTagHref(tag.id)} aria-current={tag.id === tagId ? 'page' : undefined}>
					{getTitle(tag)} <small>{notes.length}</small>
				</Link>
			</li>
		));

	return (
		<nav className={styles.sidebar} aria-label="태그">
			<ul>
				<li><Link href="/" aria-current={tagId === null ? 'page' : undefined}>전체 <small>{getTagNotes(garden, null).length}</small></Link></li>
				{renderTags(tags.filter(({ notes }) => notes.length > 1))}
			</ul>
			{single.length > 0 ? (
				<details open={single.some(({ tag }) => tag.id === tagId) || undefined}>
					<summary>글 하나에만 있는 태그 {single.length}개</summary>
					<ul>{renderTags(single)}</ul>
				</details>
			) : null}
		</nav>
	);
}
