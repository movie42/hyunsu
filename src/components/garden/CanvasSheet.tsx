'use client';

import { useEffect, useRef, useState } from 'react';
import { usePanZoom, type View } from '@/hooks/usePanZoom';
import { getBounds, moveToFront } from '@/lib/garden/layout';
import { readSource } from '@/lib/garden/source';
import type { CanvasItem, CanvasTextItem } from '@/lib/garden/types';
import { readTransfer } from './readTransfer';
import { SourceView } from './SourceView';
import type { SourceIntake, StoredSource } from './useSourceIntake';
import styles from './CanvasSheet.module.css';

interface CanvasSheetProps {
	items: CanvasItem[];
	canEdit: boolean;
	intake: SourceIntake;
	onChange: (update: (items: CanvasItem[]) => CanvasItem[]) => void;
	onRemove: (item: CanvasItem) => void;
}

interface Point {
	x: number;
	y: number;
}

interface Gesture {
	kind: 'pan' | 'move' | 'resize';
	startX: number;
	startY: number;
	view: View;
	item?: CanvasItem;
	element: HTMLElement | null;
	hasMoved: boolean;
}

const LOOKS: { look: CanvasTextItem['look']; name: string }[] = [
	{ look: 'plain', name: '글' },
	{ look: 'memo', name: '메모' },
	{ look: 'large', name: '큰 글' }
];
const MIN_WIDTH = 90;
const STEP = 36;

function getStartWidth({ source, file }: StoredSource) {
	const kind = readSource(source)?.kind;
	return kind === 'image' || kind === 'youtube' || /^(image|video)\//.test(file?.type ?? '') ? 360 : 280;
}

const getResizedWidth = (item: CanvasItem, moveX: number, view: View) => Math.max(MIN_WIDTH, item.width + moveX / view.scale);

function LinkedText({ text }: { text: string }) {
	return text.split(/(https?:\/\/[^\s)]+)/).map((part, index) =>
		index % 2 === 1 ? <a key={index} href={part} target="_blank" rel="noopener noreferrer">{part}</a> : part
	);
}

export function CanvasSheet({ items, canEdit, intake, onChange, onRemove }: CanvasSheetProps) {
	const worldRef = useRef<HTMLDivElement>(null);
	const settleTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
	const { frameRef, getView, setView, toWorld, getCenter, zoomBy, fit } = usePanZoom('pan', drawView);
	const fileRef = useRef<HTMLInputElement>(null);
	const gesture = useRef<Gesture>(null);
	const pointer = useRef<{ clientX: number; clientY: number }>(null);
	const wasDragged = useRef(false);
	const isTouched = useRef(false);
	const [selectedId, setSelectedId] = useState<string | null>(null);
	const [editingId, setEditingId] = useState<string | null>(null);
	const [isDropping, setIsDropping] = useState(false);
	const selected = items.find((item) => item.id === selectedId);

	/** Moves the sheet without rendering React again. While it moves, the browser slides one finished picture. */
	function drawView({ x, y, scale }: View) {
		const world = worldRef.current;
		if (!world) return;
		world.dataset.moving = 'true';
		world.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
		clearTimeout(settleTimer.current);
		settleTimer.current = setTimeout(() => delete world.dataset.moving, 200);
	}

	const update = (id: string, change: (item: CanvasItem) => CanvasItem) => onChange((current) => current.map((item) => (item.id === id ? change(item) : item)));

	function fitAll() {
		const elements = [...(frameRef.current?.querySelectorAll<HTMLElement>('[data-item]') ?? [])];
		const bounds = getBounds(elements.map((element) => ({ x: element.offsetLeft, y: element.offsetTop, width: element.offsetWidth, height: element.offsetHeight })));
		if (bounds) fit(bounds);
	}

	// Pictures get their height only after loading, so the sheet fits again until someone touches it.
	useEffect(() => {
		const frame = frameRef.current;
		if (!frame) return;
		const handleLoad = () => {
			if (!isTouched.current) fitAll();
		};
		handleLoad();
		frame.addEventListener('load', handleLoad, true);
		return () => frame.removeEventListener('load', handleLoad, true);
	}, []);

	function add(item: CanvasItem) {
		isTouched.current = true;
		onChange((current) => [...current, item]);
		setSelectedId(item.id);
	}

	function addText(point: Point, look: CanvasTextItem['look'], text = '') {
		const id = crypto.randomUUID();
		add({ id, kind: 'text', x: point.x, y: point.y, width: 280, look, text });
		if (!text) setEditingId(id);
	}

	function addSource(stored: StoredSource, point: Point) {
		const id = crypto.randomUUID();
		add({ id, kind: 'source', x: point.x, y: point.y, width: getStartWidth(stored), source: stored.source, title: stored.title });
		return id;
	}

	async function addFiles(files: File[], point: Point) {
		const stored = await intake.upload(files);
		stored.forEach((item, index) => addSource(item, { x: point.x + index * STEP, y: point.y + index * STEP }));
	}

	function addTransfer(transfer: DataTransfer, start: Point) {
		const { files, addresses, text } = readTransfer(transfer);
		let point = start;
		while (items.some((item) => Math.abs(item.x - point.x) < 20 && Math.abs(item.y - point.y) < 20)) point = { x: point.x + STEP, y: point.y + STEP };
		if (files.length > 0) void addFiles(files, point);
		else if (text) addText(point, 'plain', text);
		addresses.forEach((address, index) => {
			const id = addSource({ source: address, title: '' }, { x: point.x + index * STEP, y: point.y + index * STEP });
			void intake.copyAddress(address).then((stored) =>
				update(id, (item) => (item.kind === 'source' ? { ...item, source: stored.source, title: stored.title, width: item.width === 280 ? getStartWidth(stored) : item.width } : item))
			);
		});
	}

	function getMiddle(): Point {
		const center = getCenter();
		return { x: center.x - 130, y: center.y - 60 };
	}

	function remove(item: CanvasItem) {
		setSelectedId(null);
		onRemove(item);
	}

	function finishText(item: CanvasTextItem) {
		setEditingId(null);
		if (!item.text.trim()) onChange((current) => current.filter(({ id }) => id !== item.id));
	}

	// Paste and keys work anywhere on the page, not only when the sheet has focus.
	useEffect(() => {
		if (!canEdit) return;
		const isWriting = (target: EventTarget | null) => target instanceof Element && target.matches('input, textarea');
		function handlePaste(event: ClipboardEvent) {
			if (isWriting(event.target) || !event.clipboardData) return;
			event.preventDefault();
			addTransfer(event.clipboardData, pointer.current ? toWorld(pointer.current.clientX, pointer.current.clientY) : getMiddle());
		}
		function handleKeyDown(event: KeyboardEvent) {
			if (isWriting(event.target) || !selected) return;
			const isOnControl = event.target instanceof Element && event.target.closest('button, a');
			if (event.key === 'Escape') setSelectedId(null);
			else if (event.key === 'Delete' || event.key === 'Backspace') {
				event.preventDefault();
				remove(selected);
			} else if (event.key === 'Enter' && !isOnControl && selected.kind === 'text') {
				event.preventDefault();
				setEditingId(selected.id);
			}
		}
		document.addEventListener('paste', handlePaste);
		document.addEventListener('keydown', handleKeyDown);
		return () => {
			document.removeEventListener('paste', handlePaste);
			document.removeEventListener('keydown', handleKeyDown);
		};
	});

	function handlePointerDown(event: React.PointerEvent) {
		wasDragged.current = false;
		const target = event.target instanceof Element ? event.target : null;
		if (event.button !== 0 || target?.closest('[data-control], textarea, iframe, video, audio')) return;
		if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
		const element = target?.closest<HTMLElement>('[data-item]') ?? null;
		const id = element?.dataset.item;
		const item = canEdit ? items.find((candidate) => candidate.id === id) : undefined;
		gesture.current = { kind: !item ? 'pan' : target?.closest('[data-resize]') ? 'resize' : 'move', startX: event.clientX, startY: event.clientY, view: getView(), item, element, hasMoved: false };
	}

	function handlePointerMove(event: React.PointerEvent) {
		pointer.current = { clientX: event.clientX, clientY: event.clientY };
		const active = gesture.current;
		if (!active) return;
		const moveX = event.clientX - active.startX;
		const moveY = event.clientY - active.startY;
		if (!active.hasMoved) {
			if (Math.hypot(moveX, moveY) < 5) return;
			active.hasMoved = true;
			isTouched.current = true;
			wasDragged.current = true;
			event.currentTarget.setPointerCapture(event.pointerId);
			if (active.item) setSelectedId(active.item.id);
		}
		const { item, element, view } = active;
		if (!item || !element) setView({ ...view, x: view.x + moveX, y: view.y + moveY });
		else if (active.kind === 'resize') element.style.width = `${getResizedWidth(item, moveX, view)}px`;
		else element.style.translate = `${moveX / view.scale}px ${moveY / view.scale}px`;
	}

	/** The item follows the pointer by itself. Only where it ends up is written to the note. */
	function handlePointerEnd(event: React.PointerEvent) {
		const active = gesture.current;
		gesture.current = null;
		if (!active) return;
		const { item, element, view } = active;
		if (!active.hasMoved) {
			if (event.type === 'pointerup') setSelectedId(item?.id ?? null);
			return;
		}
		if (!item || !element) return;
		element.style.translate = '';
		const moveX = event.clientX - active.startX;
		const moveY = event.clientY - active.startY;
		if (event.type !== 'pointerup') element.style.width = `${item.width}px`;
		else if (active.kind === 'resize') update(item.id, (current) => ({ ...current, width: getResizedWidth(item, moveX, view) }));
		else update(item.id, (current) => ({ ...current, x: item.x + moveX / view.scale, y: item.y + moveY / view.scale }));
	}

	/** Letting go after a drag also makes a click, which would open a link or play a video. */
	function handleClickCapture(event: React.MouseEvent) {
		if (!wasDragged.current) return;
		wasDragged.current = false;
		event.preventDefault();
		event.stopPropagation();
	}

	function handleDoubleClick(event: React.MouseEvent) {
		const target = event.target instanceof Element ? event.target : null;
		if (!canEdit || target?.closest('[data-control], textarea, a, button, iframe, video, audio')) return;
		const id = target?.closest<HTMLElement>('[data-item]')?.dataset.item;
		if (!id) addText(toWorld(event.clientX, event.clientY), 'plain');
		else if (items.find((item) => item.id === id)?.kind === 'text') setEditingId(id);
	}

	function handleDrop(event: React.DragEvent) {
		event.preventDefault();
		setIsDropping(false);
		if (canEdit) addTransfer(event.dataTransfer, toWorld(event.clientX, event.clientY));
	}

	return (
		<div
			ref={frameRef}
			className={styles.sheet}
			data-dropping={isDropping}
			onPointerDown={handlePointerDown}
			onPointerMove={handlePointerMove}
			onPointerUp={handlePointerEnd}
			onPointerCancel={handlePointerEnd}
			onClickCapture={handleClickCapture}
			onDoubleClick={handleDoubleClick}
			onDragStart={(event) => event.preventDefault()}
			onDragOver={(event) => {
				event.preventDefault();
				setIsDropping(canEdit);
			}}
			onDragLeave={() => setIsDropping(false)}
			onDrop={handleDrop}
		>
			<div ref={worldRef} className={styles.world}>
				{items.map((item) => (
					<div key={item.id} className={styles.item} data-item={item.id} data-selected={item.id === selectedId} data-editable={canEdit} style={{ left: item.x, top: item.y, width: item.width }}>
						{item.kind === 'source' ? (
							<SourceView source={item.source} title={item.title} file={intake.files.find((file) => item.source === `file:${file.id}`)} />
						) : (
							<div className={styles.text} data-look={item.look}>
								{item.id === editingId ? (
									<textarea
										className={styles.write}
										aria-label="글"
										rows={1}
										autoFocus
										value={item.text}
										onChange={(event) => update(item.id, (current) => (current.kind === 'text' ? { ...current, text: event.target.value } : current))}
										onKeyDown={(event) => {
											if (event.key === 'Escape' && !event.nativeEvent.isComposing) event.currentTarget.blur();
										}}
										onBlur={() => finishText(item)}
									/>
								) : <LinkedText text={item.text} />}
							</div>
						)}
						{canEdit && item.id === selectedId ? <span className={styles.resize} data-resize aria-hidden="true" /> : null}
					</div>
				))}
			</div>
			{items.length === 0 ? (
				<p className={styles.blank}>{canEdit ? <>아무 데나 두 번 클릭해서 쓰세요.<br />이미지, 유튜브, 링크를 붙여넣거나 컴퓨터의 파일을 끌어다 놓으세요.</> : '아직 올린 것이 없어요.'}</p>
			) : null}
			{canEdit && selected ? (
				<div className={styles.itemTools} data-control>
					{selected.kind === 'text'
						? LOOKS.map(({ look, name }) => (
								<button key={look} type="button" aria-pressed={selected.look === look} onClick={() => update(selected.id, (item) => (item.kind === 'text' ? { ...item, look } : item))}>{name}</button>
							))
						: null}
					<button type="button" onClick={() => onChange((current) => moveToFront(current, selected.id))}>맨 앞으로</button>
					<button type="button" onClick={() => remove(selected)}>지우기</button>
				</div>
			) : null}
			<div className={styles.tools} data-control>
				{canEdit ? (
					<>
						<button type="button" onClick={() => addText(getMiddle(), 'plain')}>글</button>
						<button type="button" onClick={() => addText(getMiddle(), 'memo')}>메모</button>
						<button type="button" onClick={() => fileRef.current?.click()}>파일</button>
						<input
							ref={fileRef}
							type="file"
							multiple
							hidden
							onChange={(event) => {
								void addFiles([...(event.target.files ?? [])], getMiddle());
								event.target.value = '';
							}}
						/>
					</>
				) : null}
				<button type="button" onClick={() => zoomBy(0.8)} aria-label="축소">−</button>
				<button type="button" onClick={() => zoomBy(1.25)} aria-label="확대">+</button>
				<button type="button" onClick={fitAll}>전체 보기</button>
			</div>
		</div>
	);
}
