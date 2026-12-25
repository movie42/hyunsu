import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { StatsPage } from '@/components/garden/StatsPage';
import { getRepository } from '@/lib/server/garden/database';
import { getViewer } from '@/lib/server/garden/owner';
import { addDays, getSeoulDay } from '@/lib/server/garden/visits';

export const metadata: Metadata = { title: '통계', robots: { index: false, follow: false } };

const PERIODS = [7, 30, 90];

type PageProps = { searchParams: Promise<{ days?: string | string[] }> };

export default async function Page({ searchParams }: PageProps) {
	if ((await getViewer()) !== 'owner') notFound();
	const { days } = await searchParams;
	const period = PERIODS.find((item) => String(item) === days) ?? 30;
	const today = getSeoulDay(new Date());
	const stats = await (await getRepository()).loadStats(addDays(today, 1 - period), today);
	return <StatsPage stats={stats} period={period} periods={PERIODS} />;
}
