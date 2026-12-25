import { FEED_DESCRIPTION, SITE_NAME, SITE_URL } from '@/lib/site';
import { getNoteHref, getTitle } from '@/components/garden/noteText';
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

function cdata(value: string): string {
	return `<![CDATA[${value.replaceAll(']]>', ']]]]><![CDATA[>')}]]>`;
}

export async function GET() {
	const notes = (await loadPublicGarden()).notes.filter((note) => note.published);
	const items = notes
		.map((note) => {
			const url = `${SITE_URL}${getNoteHref(note.id)}`;

			return `
		<item>
			<title>${cdata(getTitle(note))}</title>
			<link>${escapeXml(url)}</link>
			<guid>${escapeXml(url)}</guid>
			<pubDate>${new Date(note.createdAt).toUTCString()}</pubDate>
		</item>`;
		})
		.join('');

	const xml = `<?xml version="1.0" encoding="UTF-8" ?>
<rss version="2.0">
	<channel>
		<title>${escapeXml(SITE_NAME)}</title>
		<description>${escapeXml(FEED_DESCRIPTION)}</description>
		<link>${escapeXml(SITE_URL)}</link>
		<language>ko</language>
		${items}
	</channel>
</rss>`;

	return new Response(xml, {
		headers: {
			'Content-Type': 'application/xml; charset=utf-8',
			'Cache-Control': 'public, max-age=0, s-maxage=3600'
		}
	});
}
