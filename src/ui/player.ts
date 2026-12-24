import type { MergerEvent } from '../event.ts';

// GW150914 takes 0.42 s and is shown 80 times slower. Every merger is slowed to take as long.
const SHOWN_S = 0.42 * 80;
const REST_MS = 2200;

export interface Player {
	time: number;
	running: boolean;
	run: (on: boolean) => void;
	seek: (time: number) => void;
	// Moves time on. Says whether anything changed.
	advance: (now: number, passed: number) => boolean;
	pace: () => string;
}

interface Options {
	event: MergerEvent;
	still: boolean;
	onChange: () => void;
	onRepeat: () => void;
}

export function createPlayer({ event, still, onChange, onRepeat }: Options): Player {
	const [from, to] = event.range;
	const slower = SHOWN_S / (to - from);
	let restUntil = 0;

	const player: Player = {
		time: still ? from / 12 : from,
		running: !still,
		run(on) {
			if (on && player.time >= to) player.time = from;
			player.running = on;
			restUntil = 0;
			onChange();
		},
		seek(time) {
			player.run(false);
			player.time = time;
		},
		pace: () => `${Math.round(slower / 5) * 5} times slower than real`,
		advance(now, passed) {
			if (!player.running) return false;
			if (player.time < to) {
				player.time = Math.min(to, player.time + (passed / 1000 / slower));
				if (player.time === to) restUntil = now + REST_MS;
				return true;
			}
			if (now < restUntil) return false;
			player.time = from;
			onRepeat();
			return true;
		},
	};
	return player;
}
