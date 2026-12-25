export interface Box {
	x: number;
	y: number;
	width: number;
	height: number;
}

export interface Bounds {
	left: number;
	top: number;
	right: number;
	bottom: number;
}

export interface Label extends Box {
	id: string;
	priority: number;
}

/** Puts each address in its own paragraph, which is what turns it into a picture or a card. */
export function insertSources(text: string, start: number, end: number, sources: string[]): { text: string; caret: number } {
	const before = text.slice(0, start);
	const gap = before === '' || before.endsWith('\n\n') ? '' : before.endsWith('\n') ? '\n' : '\n\n';
	const written = `${before}${gap}${sources.join('\n\n')}\n\n`;
	return { text: written + text.slice(end), caret: written.length };
}

const overlaps = (one: Box, other: Box) =>
	one.x < other.x + other.width && other.x < one.x + one.width && one.y < other.y + other.height && other.y < one.y + one.height;

/** Chooses the labels that fit without covering each other, the most important first. */
export function pickLabels(labels: Label[]): Set<string> {
	const placed: Label[] = [];
	for (const label of [...labels].sort((one, other) => other.priority - one.priority)) {
		if (!placed.some((item) => overlaps(item, label))) placed.push(label);
	}
	return new Set(placed.map((label) => label.id));
}

export function getBounds(boxes: Box[]): Bounds | null {
	if (boxes.length === 0) return null;
	return {
		left: Math.min(...boxes.map((box) => box.x)),
		top: Math.min(...boxes.map((box) => box.y)),
		right: Math.max(...boxes.map((box) => box.x + box.width)),
		bottom: Math.max(...boxes.map((box) => box.y + box.height))
	};
}

/** Items are drawn in order, so the last one is in front. */
export function moveToFront<T extends { id: string }>(items: T[], id: string): T[] {
	return [...items.filter((item) => item.id !== id), ...items.filter((item) => item.id === id)];
}

interface Circle {
	x: number;
	y: number;
	radius: number;
}

/** The node under the pointer. `room` is added around each one so that small nodes are easy to catch. */
export function findNodeAt<T extends Circle>(nodes: T[], { x, y }: { x: number; y: number }, room: number): T | null {
	const touched = nodes.map((node) => ({ node, distance: Math.hypot(node.x - x, node.y - y) - node.radius })).filter(({ distance }) => distance <= room);
	return touched.sort((one, other) => Math.abs(one.distance) - Math.abs(other.distance))[0]?.node ?? null;
}
