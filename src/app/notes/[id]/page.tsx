import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { NotePage } from '@/components/garden/NotePage';
import { getNoteHref, getTitle } from '@/components/garden/noteText';
import { SITE_NAME } from '@/lib/site';
import { getRepository } from '@/lib/server/garden/database';
import { loadVisibleNote } from '@/lib/server/garden/visible';
import type { GardenFile, Note } from '@/lib/garden/types';
import { renderMdx } from '@/lib/server/mdx';

type PageProps = { params: Promise<{ id: string }> };

const readId = async (params: PageProps['params']) => decodeURIComponent((await params).id);

async function loadFiles(note: Note): Promise<GardenFile[]> {
	const text = note.type === 'canvas' ? note.items.map((item) => (item.kind === 'source' ? item.source : item.text)).join('\n') : note.body;
	const ids = new Set([...text.matchAll(/file:([0-9a-f-]{36})/g)].map((match) => match[1] ?? ''));
	const repository = await getRepository();
	const files = await Promise.all([...ids].map((id) => repository.getFile(id)));
	return files.filter((file): file is GardenFile => file !== null);
}

async function renderBody(note: Note, files: GardenFile[]) {
	if (note.type === 'canvas' || !note.body.trim()) return null;
	try {
		return await renderMdx(note.body, { format: note.format, files });
	} catch (error) {
		console.warn(`Could not render ${note.id}`, error);
		return <pre>{note.body}</pre>;
	}
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
	const found = await loadVisibleNote(await readId(params));
	if (!found) return {};
	const { note } = found;
	const title = getTitle(note);
	return {
		title,
		alternates: { canonical: getNoteHref(note.id) },
		robots: note.published ? undefined : { index: false, follow: false },
		openGraph: { type: 'article', siteName: SITE_NAME, locale: 'ko_KR', title, url: getNoteHref(note.id), publishedTime: note.createdAt },
		twitter: { card: 'summary', title }
	};
}

export default async function Page({ params }: PageProps) {
	const found = await loadVisibleNote(await readId(params));
	if (!found) notFound();
	const files = await loadFiles(found.note);
	const views = found.canEdit ? ((await (await getRepository()).loadViewCounts())[found.note.id] ?? 0) : null;
	return <NotePage key={found.note.id} {...found} files={files} views={views} body={await renderBody(found.note, files)} />;
}
