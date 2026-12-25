'use client';

import { useState } from 'react';
import { importAddress, uploadFile } from '@/lib/garden/api';
import type { GardenFile } from '@/lib/garden/types';

export interface StoredSource {
	source: string;
	title: string;
	file?: GardenFile;
}

export type SourceIntake = ReturnType<typeof useSourceIntake>;

/** Stores files from the computer and copies pasted web images. */
export function useSourceIntake(initialFiles: GardenFile[], onFail: (message: string) => void) {
	const [files, setFiles] = useState(initialFiles);
	const [uploading, setUploading] = useState(0);

	async function upload(chosen: File[]): Promise<StoredSource[]> {
		setUploading((count) => count + chosen.length);
		const results = await Promise.all(
			chosen.map(async (content) => {
				try {
					return await uploadFile(content);
				} catch (error) {
					console.error(error);
					onFail(`${content.name || '파일'}을(를) 올리지 못했어요.`);
					return null;
				}
			})
		);
		const stored = results.filter((file): file is GardenFile => file !== null);
		setFiles((current) => [...current, ...stored]);
		setUploading((count) => count - chosen.length);
		return stored.map((file) => ({ source: `file:${file.id}`, title: file.name, file }));
	}

	async function copyAddress(address: string): Promise<StoredSource> {
		try {
			const stored = await importAddress(address);
			const { file } = stored;
			if (file) setFiles((current) => [...current, file]);
			return stored;
		} catch (error) {
			console.error(error);
			return { source: address, title: '' };
		}
	}

	return { files, uploading, upload, copyAddress };
}
