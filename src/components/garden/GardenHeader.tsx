import Link from 'next/link';
import { getViewer } from '@/lib/server/garden/owner';
import { SITE_NAME } from '@/lib/site';
import { GardenLinks } from './GardenLinks';
import { OwnerActions } from './OwnerActions';
import { VisitReporter } from './VisitReporter';
import styles from './GardenHeader.module.css';

export async function GardenHeader() {
	const viewer = await getViewer();
	return (
		<header className={styles.header}>
			<Link className={styles.name} href="/">
				{SITE_NAME}
			</Link>
			<GardenLinks isOwner={viewer === 'owner'} />
			{viewer === 'visitor' ? <VisitReporter /> : null}
			{viewer === 'visitor' ? null : <OwnerActions isVisitorView={viewer === 'owner-as-visitor'} />}
		</header>
	);
}
