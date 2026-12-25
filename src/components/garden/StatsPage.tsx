import Link from 'next/link';
import type { NamedCount, Stats } from '@/lib/server/garden/visits';
import { DailyChart } from './DailyChart';
import { getNoteHref } from './noteText';
import styles from './StatsPage.module.css';

const formatCount = (count: number) => count.toLocaleString('ko-KR');
const countryNames = new Intl.DisplayNames('ko', { type: 'region' });

function CountList({ title, counts, emptyText }: { title: string; counts: NamedCount[]; emptyText: string }) {
	return (
		<section>
			<h2>{title}</h2>
			{counts.length === 0 ? <p className={styles.empty}>{emptyText}</p> : (
				<ul className={styles.counts}>
					{counts.map(({ name, visitors }) => <li key={name}><span>{name}</span><span>{formatCount(visitors)}</span></li>)}
				</ul>
			)}
		</section>
	);
}

interface StatsPageProps {
	stats: Stats;
	period: number;
	periods: number[];
}

export function StatsPage({ stats, period, periods }: StatsPageProps) {
	const emptyText = '아직 기록이 없어요.';
	return (
		<main className={styles.page}>
			<div className={styles.head}>
				<h1>통계</h1>
				<nav aria-label="기간">
					{periods.map((item) => <Link key={item} href={`/stats?days=${item}`} aria-current={item === period ? 'page' : undefined}>{item}일</Link>)}
				</nav>
			</div>
			<dl className={styles.totals}>
				<div><dt>방문자</dt><dd>{formatCount(stats.visitors)}</dd></div>
				<div><dt>조회</dt><dd>{formatCount(stats.views)}</dd></div>
			</dl>
			<section>
				<h2>날짜별 방문자</h2>
				{stats.views === 0 ? <p className={styles.empty}>이 기간에는 방문 기록이 없어요.</p> : <DailyChart days={stats.days} />}
			</section>
			<section>
				<h2>인기 글</h2>
				{stats.notes.length === 0 ? <p className={styles.empty}>{emptyText}</p> : (
					<table className={styles.notes}>
						<thead><tr><th scope="col">글</th><th scope="col">최근 {period}일</th><th scope="col">전체</th></tr></thead>
						<tbody>
							{stats.notes.map(({ id, title, views, total }) => (
								<tr key={id}><th scope="row"><Link href={getNoteHref(id)}>{title || '제목 없는 노트'}</Link></th><td>{formatCount(views)}</td><td>{formatCount(total)}</td></tr>
							))}
						</tbody>
					</table>
				)}
			</section>
			<div className={styles.lists}>
				<CountList title="들어온 곳" counts={stats.referrers} emptyText={emptyText} />
				<CountList title="나라" counts={stats.countries.map(({ name, visitors }) => ({ name: countryNames.of(name) ?? name, visitors }))} emptyText={emptyText} />
				<CountList title="기기" counts={stats.devices} emptyText={emptyText} />
				<CountList title="브라우저" counts={stats.browsers} emptyText={emptyText} />
			</div>
			<p className={styles.empty}>같은 사람이 하루에 같은 글을 여러 번 열어도 한 번만 세요. 방문자는 날마다 새로 세서 더해요. 로그인한 주인과 검색 로봇은 세지 않아요.</p>
		</main>
	);
}
