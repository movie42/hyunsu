'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { reportVisit } from '@/lib/garden/api';

/** Tells the server which page was opened. Rendered for visitors only, so the owner is never counted. */
export function VisitReporter() {
	const pathname = usePathname();
	const isFirst = useRef(true);

	useEffect(() => {
		const referrer = isFirst.current ? document.referrer : '';
		isFirst.current = false;
		reportVisit(pathname, referrer).catch((error: unknown) => console.warn('The visit was not counted', error));
	}, [pathname]);

	return null;
}
