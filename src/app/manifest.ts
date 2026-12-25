import type { MetadataRoute } from 'next';
import { SITE_DESCRIPTION, SITE_NAME, THEME_COLOR } from '@/lib/site';

export default function manifest(): MetadataRoute.Manifest {
	return {
		name: SITE_NAME,
		short_name: SITE_NAME,
		description: SITE_DESCRIPTION,
		lang: 'ko',
		start_url: '/',
		display: 'standalone',
		background_color: '#ffffff',
		theme_color: THEME_COLOR,
		icons: [{ src: '/favicon.png', sizes: '512x512', type: 'image/png' }]
	};
}
