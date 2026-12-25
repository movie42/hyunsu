import type { NoteSummary, NoteType } from '@/lib/garden/types';

export const TYPE_NAMES: Record<NoteType, string> = { doc: '글', canvas: '캔버스', interest: '태그' };
export const getTitle = (note: NoteSummary) => note.title.trim() || '제목 없는 노트';
export const getNoteHref = (id: string) => `/notes/${encodeURIComponent(id)}`;
export const getDate = (value: string) => value.slice(0, 10);
export const getTagHref = (id: string) => `/?tag=${encodeURIComponent(id)}`;
/** A tag opens as the list of its notes, anything else as a page to read. */
export const getHref = ({ id, type }: NoteSummary) => (type === 'interest' ? getTagHref(id) : getNoteHref(id));
