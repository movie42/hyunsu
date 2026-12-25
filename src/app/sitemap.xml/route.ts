import { SITE_URL } from '@/lib/site';
import { getNoteHref } from '@/components/garden/noteText';
import { loadPublicGarden } from '@/lib/server/garden/visible';

export const dynamic = 'force-dynamic';

function escapeXml(value: string): string {
	return value
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;')
		.replaceAll("'", '&apos;');
}

export async function GET() {
	const notes = (await loadPublicGarden()).notes.filter((note) => note.published);
	const today = new Date().toISOString().split('T')[0];
	const urls = notes
		.map((note) => {
			const url = `${SITE_URL}${getNoteHref(note.id)}`;
			return `
	<url>
		<loc>${escapeXml(url)}</loc>
		<lastmod>${note.updatedAt}</lastmod>
	</url>`;
		})
		.join('');

	const xml = `<?xml version="1.0" encoding="UTF-8" ?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
	<url>
		<loc>${escapeXml(SITE_URL)}</loc>
		<lastmod>${today}</lastmod>
	</url>
	<url>
		<loc>${escapeXml(`${SITE_URL}/graph`)}</loc>
		<lastmod>${today}</lastmod>
	</url>
	${urls}
</urlset>`;

	return new Response(xml, {
		headers: {
			'Content-Type': 'application/xml; charset=utf-8',
			'Cache-Control': 'public, max-age=0, s-maxage=3600'
		}
	});
}
