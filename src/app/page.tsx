import { GardenHome } from '@/components/garden/GardenHome';
import { loadVisibleGarden } from '@/lib/server/garden/visible';

type PageProps = { searchParams: Promise<{ tag?: string | string[] }> };

export default async function HomePage({ searchParams }: PageProps) {
	const { tag } = await searchParams;
	const { garden, canEdit } = await loadVisibleGarden();
	const isTag = garden.notes.some((note) => note.type === 'interest' && note.id === tag);
	return <GardenHome garden={garden} canEdit={canEdit} tagId={isTag && typeof tag === 'string' ? tag : null} />;
}
