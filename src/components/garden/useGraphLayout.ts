'use client';

import { forceCollide, forceLink, forceManyBody, forceSimulation, forceX, forceY, type Simulation, type SimulationLinkDatum, type SimulationNodeDatum } from 'd3-force';
import { useEffect, useRef } from 'react';
import { countLinks } from '@/lib/garden/links';
import type { Garden, NoteSummary } from '@/lib/garden/types';

export interface GraphNode extends SimulationNodeDatum {
	id: string;
	note: NoteSummary;
	weight: number;
	radius: number;
	x: number;
	y: number;
}

export interface GraphLayout {
	nodes: GraphNode[];
	lines: { from: GraphNode; to: GraphNode }[];
}

function getRadius({ type }: NoteSummary, weight: number) {
	return type === 'interest' ? 4 + weight * 1.9 : (type === 'canvas' ? 7 : 4) + Math.sqrt(weight) * 1.6;
}

/**
 * Places linked notes near each other. While a note is dragged the others follow.
 * Positions live outside React state: `onMove` is told about every step, `onRest` when all is still.
 */
export function useGraphLayout(garden: Garden, onMove: () => void, onRest: () => void) {
	const layoutRef = useRef<GraphLayout>({ nodes: [], lines: [] });
	const simulationRef = useRef<Simulation<GraphNode, SimulationLinkDatum<GraphNode>>>(null);
	const listenersRef = useRef({ onMove, onRest });

	useEffect(() => {
		listenersRef.current = { onMove, onRest };
	});

	useEffect(() => {
		const counts = countLinks(garden.links);
		const nodes = garden.notes.map((note): GraphNode => {
			const weight = counts.get(note.id) ?? 0;
			// d3 chooses the first position of a node whose x and y are not numbers yet.
			return { id: note.id, note, weight, radius: getRadius(note, weight), x: Number.NaN, y: Number.NaN };
		});
		const byId = new Map(nodes.map((node) => [node.id, node]));
		const lines = garden.links.flatMap(({ a, b }) => {
			const from = byId.get(a);
			const to = byId.get(b);
			return from && to ? [{ from, to }] : [];
		});
		const simulation = forceSimulation(nodes)
			.force('link', forceLink<GraphNode, SimulationLinkDatum<GraphNode>>(lines.map(({ from, to }) => ({ source: from, target: to }))).distance(60))
			.force('charge', forceManyBody<GraphNode>().strength((node) => (node.note.type === 'interest' ? -260 : -90)))
			.force('collide', forceCollide<GraphNode>((node) => node.radius + 7))
			.force('x', forceX(0).strength(0.05))
			.force('y', forceY(0).strength(0.09))
			.stop();
		simulation.tick(300);
		simulation.on('tick', () => listenersRef.current.onMove()).on('end', () => listenersRef.current.onRest());
		simulationRef.current = simulation;
		layoutRef.current = { nodes, lines };
		listenersRef.current.onRest();
		return () => {
			simulation.stop();
		};
	}, [garden]);

	const getLayout = () => layoutRef.current;

	function drag(node: GraphNode, x: number, y: number) {
		node.fx = x;
		node.fy = y;
		simulationRef.current?.alphaTarget(0.3).restart();
	}

	function release(node: GraphNode) {
		node.fx = node.fy = null;
		simulationRef.current?.alphaTarget(0);
	}

	return { getLayout, drag, release };
}
