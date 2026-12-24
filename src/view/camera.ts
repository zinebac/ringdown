export type Vector = [number, number, number];

// How far each key turns and lifts the camera, and how much closer it moves.
const KEYS: Record<string, [turn: number, lift: number, closer?: number]> = {
	ArrowLeft: [-0.08, 0],
	ArrowRight: [0.08, 0],
	ArrowUp: [0, 0.08],
	ArrowDown: [0, -0.08],
	'+': [0, 0, 0.94],
	'-': [0, 0, 1.06],
};

export interface Camera {
	turn: number;
	lift: number;
	far: number;
	// Point looked at, and how near and far the camera may go.
	target: Vector;
	range: [number, number];
	// It looks out from one place instead of around one, so a drag moves the room, not the camera.
	inside?: boolean;
}

// Where the camera is, and its right, up and backward directions, looking at the target.
export function place({ turn, lift, far, target }: Camera): { eye: Vector; look: number[] } {
	const [s, c, sl, cl] = [Math.sin(turn), Math.cos(turn), Math.sin(lift), Math.cos(lift)];
	const back: Vector = [s * cl, sl, c * cl];
	return { eye: back.map((v, i) => v * far + target[i]) as Vector, look: [c, 0, -s, -s * sl, cl, -c * sl, ...back] };
}

// Drag to look around, wheel or pinch to move closer. Arrow keys do the same.
export function steer(element: HTMLElement, current: () => Camera, changed: () => void): void {
	const fingers = new Map<number, [number, number]>();
	const gap = () => {
		const [a, b] = [...fingers.values()];
		return Math.hypot(a[0] - b[0], a[1] - b[1]);
	};
	const move = (turn: number, lift: number, closer = 1) => {
		const camera = current();
		const way = camera.inside ? -0.6 : 1;
		camera.turn += turn * way;
		camera.lift = Math.min(1.5, Math.max(-1.5, camera.lift + lift * way));
		camera.far = Math.min(camera.range[1], Math.max(camera.range[0], camera.far * closer));
		changed();
	};
	element.addEventListener('pointerdown', (event) => {
		element.setPointerCapture(event.pointerId);
		fingers.set(event.pointerId, [event.clientX, event.clientY]);
	});
	element.addEventListener('pointermove', (event) => {
		const old = fingers.get(event.pointerId);
		if (!old) return;
		const before = fingers.size === 2 ? gap() : 0;
		fingers.set(event.pointerId, [event.clientX, event.clientY]);
		if (fingers.size === 2) move(0, 0, before / Math.max(1, gap()));
		else move((old[0] - event.clientX) * 0.005, (event.clientY - old[1]) * 0.005);
	});
	for (const name of ['pointerup', 'pointercancel'] as const) element.addEventListener(name, (event) => fingers.delete(event.pointerId));
	element.addEventListener('wheel', (event) => {
		event.preventDefault();
		move(0, 0, Math.exp(event.deltaY * 0.001));
	}, { passive: false });
	element.addEventListener('keydown', (event) => {
		const step = KEYS[event.key];
		if (!step) return;
		event.preventDefault();
		move(...step);
	});
}
