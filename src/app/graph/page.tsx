import type { Metadata } from 'next';
import { GardenGraph } from '@/components/garden/GardenGraph';
import { loadVisibleGarden } from '@/lib/server/garden/visible';

export const metadata: Metadata = { title: '그래프', alternates: { canonical: '/graph' } };

type PageProps = { searchParams: Promise<{ note?: string | string[] }> };

export default async function GraphPage({ searchParams }: PageProps) {
	const { note } = await searchParams;
	const { garden, canEdit } = await loadVisibleGarden();
	return <GardenGraph garden={garden} canEdit={canEdit} initialNoteId={typeof note === 'string' ? note : null} />;
}
