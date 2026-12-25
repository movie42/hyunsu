import type { View } from '@/hooks/usePanZoom';
import { getTitle } from './noteText';
import type { GraphLayout, GraphNode } from './useGraphLayout';

const NAME_LENGTH = 26;
const FADED = 0.12;
const NAME_MARGIN = 4;
const NEW_IMAGES_PER_FRAME = 4;

/** How visible a node and its name are now. They move a little towards their goal on every frame. */
export interface Look {
	node: number;
	name: number;
}

export interface GraphColors {
	doc: string;
	interest: string;
	canvas: string;
	text: string;
	background: string;
	font: string;
}

/** A name drawn once and then reused: drawing letters at a new size on every frame made zooming slow. */
export interface NameImage {
	image: HTMLCanvasElement;
	name: string;
	size: number;
	/** Pixels per unit of the graph, a power of two. */
	sharpness: number;
}

export interface GraphPicture {
	layout: GraphLayout;
	view: View;
	looks: Map<string, Look>;
	nameImages: Map<string, NameImage>;
	near: Set<string> | null;
	selectedId: string | null;
	focusedId: string | null;
	colors: GraphColors;
}

export function getName({ note }: GraphNode) {
	const title = getTitle(note);
	return title.length > NAME_LENGTH ? `${title.slice(0, NAME_LENGTH - 1)}…` : title;
}

export const getFontSize = ({ note, weight }: GraphNode) => (note.type === 'interest' ? 11 + Math.sqrt(weight) * 2.4 : 12);

export function readColors(element: Element): GraphColors {
	const style = getComputedStyle(element);
	const read = (name: string) => style.getPropertyValue(`--color-${name}`).trim();
	return { doc: read('doc'), interest: read('hl2'), canvas: read('canvas'), text: read('basic'), background: read('surface'), font: style.fontFamily };
}

function makeNameImage(node: GraphNode, sharpness: number, { text, background, font }: GraphColors): NameImage | null {
	const image = document.createElement('canvas');
	const context = image.getContext('2d');
	if (!context) return null;
	const name = getName(node);
	const size = getFontSize(node);
	const fontStyle = `${node.note.type === 'interest' ? 700 : 400} ${size}px ${font}`;
	context.font = fontStyle;
	image.width = Math.ceil((context.measureText(name).width + NAME_MARGIN * 2) * sharpness);
	image.height = Math.ceil((size * 1.4 + NAME_MARGIN * 2) * sharpness);
	context.scale(sharpness, sharpness);
	context.font = fontStyle;
	context.lineJoin = 'round';
	context.lineWidth = 4;
	context.strokeStyle = background;
	context.fillStyle = text;
	context.strokeText(name, NAME_MARGIN, NAME_MARGIN + size);
	context.fillText(name, NAME_MARGIN, NAME_MARGIN + size);
	return { image, name, size, sharpness };
}

/** Draws one frame. True when some names still need a sharper image, which a later frame makes. */
export function drawGraph(context: CanvasRenderingContext2D, { layout, view, looks, nameImages, near, selectedId, focusedId, colors }: GraphPicture): boolean {
	const { canvas } = context;
	const density = canvas.width / Math.max(1, canvas.clientWidth);
	context.setTransform(1, 0, 0, 1, 0, 0);
	context.clearRect(0, 0, canvas.width, canvas.height);
	context.setTransform(density * view.scale, 0, 0, density * view.scale, density * view.x, density * view.y);

	context.lineWidth = 1.2;
	for (const { from, to } of layout.lines) {
		const isNear = near !== null && (from.id === selectedId || to.id === selectedId);
		context.globalAlpha = isNear ? 1 : near ? FADED : 0.55;
		context.strokeStyle = isNear ? colors.interest : colors.doc;
		context.beginPath();
		context.moveTo(from.x, from.y);
		context.lineTo(to.x, to.y);
		context.stroke();
	}

	for (const node of layout.nodes) {
		context.globalAlpha = looks.get(node.id)?.node ?? 1;
		context.fillStyle = colors[node.note.type];
		context.beginPath();
		context.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
		context.fill();
		if (node.id !== focusedId) continue;
		context.lineWidth = 3;
		context.strokeStyle = colors.text;
		context.stroke();
	}

	const sharpness = 2 ** Math.ceil(Math.log2(view.scale * density));
	let newImages = 0;
	let isWaiting = false;
	for (const node of layout.nodes) {
		const opacity = looks.get(node.id)?.name ?? 0;
		if (opacity < 0.02) continue;
		let name = nameImages.get(node.id) ?? null;
		const isOld = !name || name.sharpness !== sharpness || name.name !== getName(node) || name.size !== getFontSize(node);
		if (isOld && newImages < NEW_IMAGES_PER_FRAME) {
			name = makeNameImage(node, sharpness, colors);
			if (name) nameImages.set(node.id, name);
			newImages += 1;
		} else if (isOld) isWaiting = true;
		if (!name) continue;
		const width = name.image.width / name.sharpness;
		context.globalAlpha = opacity;
		context.drawImage(name.image, node.x - width / 2, node.y + node.radius + 3 - NAME_MARGIN, width, name.image.height / name.sharpness);
	}
	context.globalAlpha = 1;
	return isWaiting;
}

/** Opacity each node and name should reach. */
export function getGoal(id: string, near: Set<string> | null, isNamed: boolean): Look {
	return { node: near && !near.has(id) ? FADED : 1, name: isNamed ? 1 : 0 };
}
