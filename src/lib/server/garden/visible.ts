import { toPublicGarden } from '@/lib/garden/links';
import type { Garden, Note } from '@/lib/garden/types';
import { getRepository } from './database';
import { getViewer } from './owner';

export async function loadPublicGarden(): Promise<Garden> {
	return toPublicGarden(await (await getRepository()).loadGarden());
}

/** The garden this visitor or owner may see. */
export async function loadVisibleGarden(): Promise<{ garden: Garden; canEdit: boolean }> {
	const canEdit = (await getViewer()) === 'owner';
	return { garden: canEdit ? await (await getRepository()).loadGarden() : await loadPublicGarden(), canEdit };
}

export async function loadVisibleNote(id: string): Promise<{ note: Note; garden: Garden; canEdit: boolean } | null> {
	const { garden, canEdit } = await loadVisibleGarden();
	if (!garden.notes.some((note) => note.id === id)) return null;
	const note = await (await getRepository()).getNote(id);
	if (!note) return null;
	// A private interest is listed because a public note uses it. What the owner wrote in it stays private.
	const isBodyHidden = !canEdit && !note.published && note.type === 'interest';
	return { note: isBodyHidden ? { ...note, body: '' } : note, garden, canEdit };
}
