import Link from 'next/link';
import { rankInterests } from '@/lib/garden/links';
import type { Garden } from '@/lib/garden/types';
import { getHref, getTitle } from './noteText';
import styles from './InterestRanking.module.css';

const SHOWN = 12;

export function InterestRanking({ garden }: { garden: Garden }) {
	const ranking = rankInterests(garden).filter(({ weight }) => weight > 1).slice(0, SHOWN);
	const most = ranking[0]?.weight ?? 1;
	if (ranking.length === 0) return <p className={styles.empty}>노트 두 개가 같은 태그로 이어지면 여기 나와요.</p>;
	return (
		<ol>
			{ranking.map(({ interest, weight }) => (
				<li key={interest.id}>
					<Link className={styles.interest} href={getHref(interest)}>
						<strong>{getTitle(interest)}</strong>
						<small>노트 {weight}개</small>
						<meter className={styles.weight} min={0} max={most} value={weight} aria-hidden="true" />
					</Link>
				</li>
			))}
		</ol>
	);
}
