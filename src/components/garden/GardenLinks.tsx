'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import styles from './GardenHeader.module.css';

export function GardenLinks({ isOwner }: { isOwner: boolean }) {
	const pathname = usePathname();
	return (
		<nav className={styles.links} aria-label="보기">
			<Link href="/" aria-current={pathname === '/' ? 'page' : undefined}>노트</Link>
			<Link href="/graph" aria-current={pathname === '/graph' ? 'page' : undefined}>그래프</Link>
			{isOwner ? <Link href="/stats" aria-current={pathname === '/stats' ? 'page' : undefined}>통계</Link> : null}
		</nav>
	);
}
