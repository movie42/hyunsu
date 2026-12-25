export type NoteType = 'doc' | 'canvas' | 'interest';

/** What lists and the graph need. An interest is a note other notes gather around. */
export interface NoteSummary {
	id: string;
	type: NoteType;
	title: string;
	published: boolean;
	createdAt: string;
	updatedAt: string;
}

interface CanvasItemBase {
	id: string;
	x: number;
	y: number;
	width: number;
}

export interface CanvasTextItem extends CanvasItemBase {
	kind: 'text';
	look: 'plain' | 'memo' | 'large';
	text: string;
}

/** `source` is a web address or `file:<id>` for a stored file. */
export interface CanvasSourceItem extends CanvasItemBase {
	kind: 'source';
	source: string;
	title: string;
}

export type CanvasItem = CanvasTextItem | CanvasSourceItem;

export interface TextNote extends NoteSummary {
	type: 'doc' | 'interest';
	/** Imported posts use MDX components. Notes written in the garden are plain Markdown. */
	format: 'md' | 'mdx';
	body: string;
}

export interface CanvasNote extends NoteSummary {
	type: 'canvas';
	items: CanvasItem[];
}

export type Note = TextNote | CanvasNote;

export interface GardenLink {
	a: string;
	b: string;
}

export interface GardenFile {
	id: string;
	name: string;
	type: string;
	size: number;
}

export interface Garden {
	notes: NoteSummary[];
	links: GardenLink[];
}
