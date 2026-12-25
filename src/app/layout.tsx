import type { Metadata, Viewport } from 'next';
import { GardenHeader } from '@/components/garden/GardenHeader';
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL, THEME_COLOR } from '@/lib/site';
import './globals.css';

export const metadata: Metadata = {
	metadataBase: new URL(SITE_URL),
	title: {
		default: SITE_NAME,
		template: `%s | ${SITE_NAME}`
	},
	description: SITE_DESCRIPTION,
	applicationName: SITE_NAME,
	appleWebApp: { title: SITE_NAME },
	icons: {
		icon: '/favicon.png',
		apple: '/favicon.png'
	},
	alternates: {
		canonical: '/',
		types: {
			'application/rss+xml': '/feed.xml'
		}
	},
	openGraph: {
		type: 'website',
		locale: 'ko_KR',
		url: SITE_URL,
		siteName: SITE_NAME,
		title: SITE_NAME,
		description: SITE_DESCRIPTION
	},
	twitter: { card: 'summary', title: SITE_NAME, description: SITE_DESCRIPTION }
};

export const viewport: Viewport = { themeColor: THEME_COLOR };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
	return (
		<html lang="ko">
			<body>
				<GardenHeader />
				{children}
			</body>
		</html>
	);
}
