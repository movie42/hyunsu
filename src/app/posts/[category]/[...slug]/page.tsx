import { permanentRedirect } from 'next/navigation';

type PageProps = { params: Promise<{ slug: string[] }> };

/** Addresses from before the garden. Each post kept its slug as the note's id. */
export default async function OldPostPage({ params }: PageProps) {
	permanentRedirect(`/notes/${(await params).slug.join('/')}`);
}
