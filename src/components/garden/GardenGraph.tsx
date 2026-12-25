'use client';

import { useEffect, useRef, useState } from 'react';
import { usePanZoom, type View } from '@/hooks/usePanZoom';
import { findNodeAt, getBounds, pickLabels } from '@/lib/garden/layout';
import { getLinkedNotes } from '@/lib/garden/links';
import type { Garden } from '@/lib/garden/types';
import { drawGraph, getFontSize, getGoal, getName, type GraphColors, type Look, type NameImage, readColors } from './drawGraph';
import { GraphDetails } from './GraphDetails';
import { getTitle } from './noteText';
import { type GraphNode, useGraphLayout } from './useGraphLayout';
import styles from './GardenGraph.module.css';

interface GardenGraphProps {
	garden: Garden;
	canEdit: boolean;
	initialNoteId: string | null;
}

interface Gesture {
	startX: number;
	startY: number;
	view: View;
	/** The node being held and where on it the pointer took hold. */
	held: { node: GraphNode; offsetX: number; offsetY: number } | null;
	hasMoved: boolean;
}

const CLOSE_SCALE = 1.6;
const MOVE_START = 5;
const FADE_TIME = 80;
const ZOOM_TIME = 45;

const approach = (from: number, to: number, share: number) => (Math.abs(to - from) < 0.004 ? to : from + (to - from) * share);

export function GardenGraph({ garden, canEdit, initialNoteId }: GardenGraphProps) {
	const { frameRef, getView, setView, toWorld, zoomBy, fit } = usePanZoom('zoom', paint);
	const { getLayout, drag, release } = useGraphLayout(garden, paint, handleRest);
	const [selectedId, setSelectedId] = useState(garden.notes.some((note) => note.id === initialNoteId) ? initialNoteId : null);
	const canvasRef = useRef<HTMLCanvasElement>(null);
	const colorsRef = useRef<GraphColors>(null);
	const gesture = useRef<Gesture>(null);
	const pointedIdRef = useRef<string>(null);
	const focusedIdRef = useRef<string>(null);
	// What is on screen now. Nothing here goes through React, so moving never renders.
	const looksRef = useRef(new Map<string, Look>());
	const nameImagesRef = useRef(new Map<string, NameImage>());
	const namesRef = useRef<{ ids: Set<string>; isClose: boolean } | null>(null);
	const shownViewRef = useRef<View>(null);
	const lastPaint = useRef(0);
	const nextPaint = useRef(0);

	const near = selectedId ? new Set([selectedId, ...getLinkedNotes(garden, selectedId).map((note) => note.id)]) : null;

	/** Names are chosen while the graph is still, and stay with their nodes while it moves. */
	function chooseNames(isClose: boolean) {
		const labels = getLayout()
			.nodes.filter(({ id, note }) => (near ? near.has(id) : note.type !== 'doc' || isClose))
			.map((node) => {
				const size = getFontSize(node);
				const width = getName(node).length * size * 0.9 + 8;
				const priority = (node.id === selectedId ? 10_000 : 0) + (node.note.type === 'interest' ? 1000 : 0) + node.weight;
				return { id: node.id, x: node.x - width / 2, y: node.y + node.radius + 3, width, height: size + 5, priority };
			});
		return { ids: pickLabels(labels), isClose };
	}

	function moveView(share: number): View {
		const goal = getView();
		const shown = shownViewRef.current;
		if (!shown || gesture.current) return goal;
		const isThere = Math.abs(goal.x - shown.x) < 0.3 && Math.abs(goal.y - shown.y) < 0.3 && Math.abs(goal.scale / shown.scale - 1) < 0.001;
		if (isThere) return goal;
		const blend = (from: number, to: number) => from + (to - from) * share;
		return { x: blend(shown.x, goal.x), y: blend(shown.y, goal.y), scale: blend(shown.scale, goal.scale) };
	}

	function paint() {
		const canvas = canvasRef.current;
		const context = canvas?.getContext('2d');
		if (!canvas || !context) return;
		cancelAnimationFrame(nextPaint.current);
		const now = performance.now();
		const passed = Math.min(50, now - lastPaint.current);
		lastPaint.current = now;
		const isStill = matchMedia('(prefers-reduced-motion: reduce)').matches;
		const getShare = (time: number) => (isStill ? 1 : 1 - Math.exp(-passed / time));

		const view = moveView(getShare(ZOOM_TIME));
		shownViewRef.current = view;
		const isClose = getView().scale > CLOSE_SCALE;
		if (namesRef.current?.isClose !== isClose) namesRef.current = chooseNames(isClose);

		let isChanging = view !== getView();
		const layout = getLayout();
		for (const { id } of layout.nodes) {
			const isNamed = namesRef.current.ids.has(id) || id === pointedIdRef.current || id === focusedIdRef.current;
			const goal = getGoal(id, near, isNamed);
			const look = looksRef.current.get(id) ?? goal;
			const next = { node: approach(look.node, goal.node, getShare(FADE_TIME)), name: approach(look.name, goal.name, getShare(FADE_TIME)) };
			looksRef.current.set(id, next);
			isChanging ||= next.node !== goal.node || next.name !== goal.name;
		}

		colorsRef.current ??= readColors(canvas);
		const isWaiting = drawGraph(context, { layout, view, looks: looksRef.current, nameImages: nameImagesRef.current, near, selectedId, focusedId: focusedIdRef.current, colors: colorsRef.current });
		if (isChanging || isWaiting) nextPaint.current = requestAnimationFrame(() => paintRef.current());
	}

	const paintRef = useRef(paint);

	function handleRest() {
		namesRef.current = null;
		if (!shownViewRef.current) {
			const bounds = getBounds(getLayout().nodes.map(({ x, y, radius }) => ({ x: x - radius - 30, y: y - radius - 10, width: radius * 2 + 60, height: radius * 2 + 40 })));
			if (bounds) fit(bounds, 1.5);
			return;
		}
		paint();
	}

	useEffect(() => {
		paintRef.current = paint;
	});

	useEffect(() => {
		namesRef.current = null;
		if (shownViewRef.current) paintRef.current();
	}, [selectedId]);

	useEffect(() => {
		const canvas = canvasRef.current;
		if (!canvas) return;
		const observer = new ResizeObserver(() => {
			canvas.width = Math.round(canvas.clientWidth * devicePixelRatio);
			canvas.height = Math.round(canvas.clientHeight * devicePixelRatio);
			if (shownViewRef.current) paintRef.current();
		});
		observer.observe(canvas);
		// Names are drawn once more when the web font has arrived.
		document.fonts.ready.then(() => {
			nameImagesRef.current.clear();
			if (shownViewRef.current) paintRef.current();
		});
		return () => {
			observer.disconnect();
			cancelAnimationFrame(nextPaint.current);
		};
	}, []);

	function findNode(event: React.PointerEvent) {
		return findNodeAt(getLayout().nodes, toWorld(event.clientX, event.clientY), 5 / getView().scale);
	}

	function point(node: GraphNode | null) {
		if (canvasRef.current) canvasRef.current.style.cursor = node ? 'pointer' : '';
		if (pointedIdRef.current === (node?.id ?? null)) return;
		pointedIdRef.current = node?.id ?? null;
		paint();
	}

	function handlePointerDown(event: React.PointerEvent) {
		if (event.button !== 0 || (event.target instanceof Element && event.target.closest('[data-control]'))) return;
		const node = findNode(event);
		const { x, y } = toWorld(event.clientX, event.clientY);
		gesture.current = { startX: event.clientX, startY: event.clientY, view: getView(), held: node && { node, offsetX: node.x - x, offsetY: node.y - y }, hasMoved: false };
		event.currentTarget.setPointerCapture(event.pointerId);
	}

	function handlePointerMove(event: React.PointerEvent) {
		const active = gesture.current;
		if (!active) return point(findNode(event));
		if (!active.hasMoved) {
			if (Math.hypot(event.clientX - active.startX, event.clientY - active.startY) < MOVE_START) return;
			// Start from here, so that nothing jumps by the distance it took to notice the move.
			gesture.current = { ...active, startX: event.clientX, startY: event.clientY, hasMoved: true };
			return;
		}
		if (active.held) {
			const { x, y } = toWorld(event.clientX, event.clientY);
			drag(active.held.node, x + active.held.offsetX, y + active.held.offsetY);
		} else setView({ ...active.view, x: active.view.x + event.clientX - active.startX, y: active.view.y + event.clientY - active.startY });
	}

	function handlePointerEnd(event: React.PointerEvent) {
		const active = gesture.current;
		gesture.current = null;
		if (!active) return;
		if (active.held && active.hasMoved) release(active.held.node);
		if (!active.hasMoved && event.type === 'pointerup') setSelectedId(active.held?.node.id ?? null);
	}

	function handleFocus(id: string | null) {
		focusedIdRef.current = id;
		paint();
	}

	return (
		<main className={styles.graph}>
			<div
				ref={frameRef}
				className={styles.sky}
				onPointerDown={handlePointerDown}
				onPointerMove={handlePointerMove}
				onPointerUp={handlePointerEnd}
				onPointerCancel={handlePointerEnd}
				onPointerLeave={() => {
					if (!gesture.current) point(null);
				}}
			>
				<canvas ref={canvasRef} className={styles.drawing} aria-hidden />
				<ul className={styles.list} aria-label="노트와 태그 그래프">
					{garden.notes.map((note) => (
						<li key={note.id}>
							<button type="button" aria-pressed={note.id === selectedId} onClick={() => setSelectedId(note.id)} onFocus={() => handleFocus(note.id)} onBlur={() => handleFocus(null)}>
								{getTitle(note)}
							</button>
						</li>
					))}
				</ul>
				<p className={styles.legend}>
					<span data-type="interest">태그 (이어진 노트가 많을수록 크다)</span>
					<span data-type="doc">글</span>
					<span data-type="canvas">캔버스</span>
				</p>
				<div className={styles.zoom} data-control>
					<button type="button" onClick={() => zoomBy(1 / 1.3)} aria-label="축소">−</button>
					<button type="button" onClick={() => zoomBy(1.3)} aria-label="확대">+</button>
				</div>
			</div>
			<GraphDetails garden={garden} canEdit={canEdit} note={garden.notes.find((note) => note.id === selectedId) ?? null} onClose={() => setSelectedId(null)} />
		</main>
	);
}
