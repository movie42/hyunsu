'use client';

import { useEffect, useRef } from 'react';
import type { Bounds } from '@/lib/garden/layout';

export interface View {
	x: number;
	y: number;
	scale: number;
}

const MIN_SCALE = 0.15;
const MAX_SCALE = 4;

function zoomView(view: View, factor: number, x: number, y: number): View {
	const scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, view.scale * factor));
	return { scale, x: x - ((x - view.x) * scale) / view.scale, y: y - ((y - view.y) * scale) / view.scale };
}

/**
 * Pan and zoom for the canvas and the graph. `wheel` says what a plain scroll does.
 * The view lives outside React state: `draw` runs at most once per frame, however fast events arrive.
 */
export function usePanZoom(wheel: 'pan' | 'zoom', draw: (view: View) => void) {
	const frameRef = useRef<HTMLDivElement>(null);
	const viewRef = useRef<View>({ x: 0, y: 0, scale: 1 });
	const drawRef = useRef(draw);
	const frameRequest = useRef(0);

	useEffect(() => {
		drawRef.current = draw;
	});

	useEffect(() => () => cancelAnimationFrame(frameRequest.current), []);

	function setView(next: View) {
		viewRef.current = next;
		cancelAnimationFrame(frameRequest.current);
		frameRequest.current = requestAnimationFrame(() => drawRef.current(viewRef.current));
	}

	const getView = () => viewRef.current;

	useEffect(() => {
		const frame = frameRef.current;
		if (!frame) return;
		// React listens to wheel passively, so preventDefault needs a listener of our own.
		function handleWheel(event: WheelEvent) {
			event.preventDefault();
			const box = event.currentTarget instanceof HTMLElement ? event.currentTarget.getBoundingClientRect() : new DOMRect();
			const isPinch = event.ctrlKey || event.metaKey;
			const current = viewRef.current;
			setView(
				isPinch || wheel === 'zoom'
					? zoomView(current, Math.exp(-event.deltaY * (isPinch ? 0.01 : 0.002)), event.clientX - box.left, event.clientY - box.top)
					: { ...current, x: current.x - event.deltaX, y: current.y - event.deltaY }
			);
		}
		frame.addEventListener('wheel', handleWheel, { passive: false });
		return () => frame.removeEventListener('wheel', handleWheel);
	}, [wheel]);

	function toWorld(clientX: number, clientY: number) {
		const box = frameRef.current?.getBoundingClientRect() ?? new DOMRect();
		const { x, y, scale } = viewRef.current;
		return { x: (clientX - box.left - x) / scale, y: (clientY - box.top - y) / scale };
	}

	function getCenter() {
		const box = frameRef.current?.getBoundingClientRect() ?? new DOMRect();
		return toWorld(box.left + box.width / 2, box.top + box.height / 2);
	}

	function zoomBy(factor: number) {
		const frame = frameRef.current;
		if (frame) setView(zoomView(viewRef.current, factor, frame.clientWidth / 2, frame.clientHeight / 2));
	}

	function fit({ left, top, right, bottom }: Bounds, maxScale = 1) {
		const frame = frameRef.current;
		if (!frame) return;
		const scale = Math.min(maxScale, Math.max(MIN_SCALE, Math.min((frame.clientWidth - 60) / (right - left), (frame.clientHeight - 90) / (bottom - top))));
		setView({ scale, x: (frame.clientWidth - (right - left) * scale) / 2 - left * scale, y: (frame.clientHeight - 50 - (bottom - top) * scale) / 2 - top * scale });
	}

	return { frameRef, getView, setView, toWorld, getCenter, zoomBy, fit };
}
