'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { KEEPALIVE_LENGTH, saveNote } from '@/lib/garden/api';
import type { Note } from '@/lib/garden/types';

export type SaveStatus = 'saved' | 'saving' | 'failed';

/** Holds the note being written and saves it shortly after each change, one request at a time. */
export function useNoteDraft<T extends Note>(initial: T) {
	const router = useRouter();
	const [draft, setDraft] = useState(initial);
	const [status, setStatus] = useState<SaveStatus>('saved');
	const latest = useRef(initial);
	const isWaiting = useRef(false);
	const hasChanged = useRef(false);
	const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
	const queue = useRef(Promise.resolve());

	function flush(): Promise<void> {
		clearTimeout(timer.current);
		queue.current = queue.current.then(async () => {
			if (!isWaiting.current) return;
			isWaiting.current = false;
			try {
				await saveNote(latest.current);
				if (!isWaiting.current) setStatus('saved');
			} catch (error) {
				console.error(error);
				isWaiting.current = true;
				setStatus('failed');
				timer.current = setTimeout(flush, 5000);
			}
		});
		return queue.current;
	}

	function change(update: (note: T) => T) {
		latest.current = { ...update(latest.current), updatedAt: new Date().toISOString() };
		isWaiting.current = true;
		hasChanged.current = true;
		setDraft(latest.current);
		setStatus('saving');
		clearTimeout(timer.current);
		timer.current = setTimeout(flush, 600);
	}

	/** Drops what is not saved yet, so a deleted note is not written back. */
	function discard() {
		clearTimeout(timer.current);
		isWaiting.current = false;
		return queue.current;
	}

	useEffect(() => {
		const saveNow = () => void flush();
		function warnLongNote(event: BeforeUnloadEvent) {
			if (isWaiting.current && JSON.stringify(latest.current).length >= KEEPALIVE_LENGTH) event.preventDefault();
		}
		window.addEventListener('pagehide', saveNow);
		window.addEventListener('beforeunload', warnLongNote);
		return () => {
			window.removeEventListener('pagehide', saveNow);
			window.removeEventListener('beforeunload', warnLongNote);
			// The browser's Back button would otherwise bring back the note as it was before these changes.
			if (hasChanged.current) void flush().then(() => router.refresh());
		};
	}, []);

	return { draft, status, change, flush, discard };
}
