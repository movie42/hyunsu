'use client';

import { useState } from 'react';
import { readSource } from '@/lib/garden/source';
import type { GardenFile } from '@/lib/garden/types';
import styles from './SourceView.module.css';

interface SourceViewProps {
	source: string;
	title: string;
	file?: GardenFile;
}

function formatSize(size: number) {
	return size >= 1_000_000 ? `${(size / 1_000_000).toFixed(1)}MB` : `${Math.max(1, Math.round(size / 1000))}KB`;
}

export function SourceView({ source, title, file }: SourceViewProps) {
	const [isPlaying, setIsPlaying] = useState(false);
	const content = readSource(source);
	if (!content) return null;

	switch (content.kind) {
		case 'youtube':
			return isPlaying ? (
				<iframe
					className={styles.video}
					src={`https://www.youtube.com/embed/${content.videoId}?autoplay=1&start=${content.start}`}
					title={title || '유튜브 영상'}
					allow="autoplay; encrypted-media; picture-in-picture"
					referrerPolicy="strict-origin-when-cross-origin"
					allowFullScreen
				/>
			) : (
				<button type="button" className={styles.video} onClick={() => setIsPlaying(true)} aria-label={`${title || '유튜브 영상'} 재생`}>
					<img decoding="async" className={styles.thumbnail} src={`https://i.ytimg.com/vi/${content.videoId}/hqdefault.jpg`} alt="" draggable={false} />
					<span className={styles.play}>재생</span>
				</button>
			);
		case 'image':
			return <img decoding="async" className={styles.image} src={content.url} alt={title} draggable={false} />;
		case 'page': {
			const { hostname, pathname } = new URL(content.url);
			return (
				<a className={styles.card} href={content.url} target="_blank" rel="noopener noreferrer" draggable={false}>
					<strong>{title || hostname}</strong>
					<small>{title ? hostname : pathname}</small>
				</a>
			);
		}
		case 'file': {
			const address = `/api/files/${content.fileId}`;
			const [family] = file?.type.split('/') ?? [];
			if (family === 'image') return <img decoding="async" className={styles.image} src={address} alt={file?.name ?? ''} draggable={false} />;
			if (family === 'video') return <video className={styles.image} src={address} controls />;
			if (family === 'audio') return <audio className={styles.audio} src={address} controls />;
			return (
				<a className={styles.card} href={address} target="_blank" rel="noopener noreferrer" draggable={false}>
					<strong>{file?.name ?? '파일'}</strong>
					{file ? <small>{formatSize(file.size)}</small> : null}
				</a>
			);
		}
		default: {
			const unknownKind: never = content;
			return unknownKind;
		}
	}
}
