import type { DayCount } from '@/lib/server/garden/visits';
import styles from './DailyChart.module.css';

const formatDay = (day: string) => `${Number(day.slice(5, 7))}월 ${Number(day.slice(8))}일`;

/** Bars of visitors a day. Every number is also in the table below the chart. */
export function DailyChart({ days }: { days: DayCount[] }) {
	const most = Math.max(1, ...days.map((item) => item.visitors));
	const middle = days[Math.floor(days.length / 2)];
	return (
		<>
			<div className={styles.chart}>
				<span className={styles.most}>{most.toLocaleString('ko-KR')}명</span>
				<ol className={styles.bars}>
					{days.map(({ day, visitors, views }, index) => (
						<li key={day} tabIndex={0} data-side={index < days.length / 2 ? 'left' : 'right'} aria-label={`${formatDay(day)}, 방문자 ${visitors}명, 조회 ${views}`}>
							<span className={styles.bar} style={{ height: `${(visitors / most) * 100}%` }} />
							<span className={styles.tip} aria-hidden="true"><strong>방문자 {visitors}명</strong>조회 {views}<br />{formatDay(day)}</span>
						</li>
					))}
				</ol>
				<p className={styles.axis} aria-hidden="true">
					{[days[0], middle, days.at(-1)].map((item, index) => <span key={index}>{item ? formatDay(item.day) : null}</span>)}
				</p>
			</div>
			<details className={styles.table}>
				<summary>표로 보기</summary>
				<table>
					<thead><tr><th scope="col">날짜</th><th scope="col">방문자</th><th scope="col">조회</th></tr></thead>
					<tbody>{days.toReversed().map(({ day, visitors, views }) => <tr key={day}><th scope="row">{day}</th><td>{visitors}</td><td>{views}</td></tr>)}</tbody>
				</table>
			</details>
		</>
	);
}
