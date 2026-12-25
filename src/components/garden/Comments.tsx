'use client';

import { useEffect, useRef } from 'react';
import type { Thread } from '@/lib/garden/comments';
import styles from './Comments.module.css';

/** Comments are GitHub discussions of the blog's repository, shown by Giscus. */
export function Comments({ term, isExact }: Thread) {
	const containerRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		const container = containerRef.current;
		if (!container) return;
		const script = document.createElement('script');
		script.src = 'https://giscus.app/client.js';
		script.async = true;
		script.crossOrigin = 'anonymous';
		Object.assign(script.dataset, {
			repo: 'movie42/hyunsu',
			repoId: 'R_kgDOJKwX2A',
			category: 'General',
			categoryId: 'DIC_kwDOJKwX2M4CbPLg',
			mapping: 'specific',
			term,
			strict: isExact ? '1' : '0',
			reactionsEnabled: '1',
			emitMetadata: '0',
			inputPosition: 'top',
			theme: 'noborder_light',
			lang: 'ko',
			loading: 'lazy'
		});
		container.replaceChildren(script);
		return () => container.replaceChildren();
	}, [term, isExact]);

	return (
		<section className={styles.comments} aria-label="댓글">
			<div ref={containerRef} />
		</section>
	);
}
