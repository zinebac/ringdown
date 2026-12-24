import type { Detector, MergerEvent } from '../event.ts';
import { play, type Playing } from './sound.ts';

// GW150914 takes 0.42 s and is shown 80 times slower. Every merger is slowed to take as long.
const SHOWN_S = 0.42 * 80;
const REST_MS = 2200;

export interface Player {
	time: number;
	running: boolean;
	run: (on: boolean) => void;
	// Runs from the start, or rests there where the visitor prefers a still picture.
	restart: () => void;
	seek: (time: number) => void;
	hear: (detector: Detector) => Promise<void>;
	hush: () => void;
	// Moves time on. Says whether anything changed.
	advance: (now: number, passed: number) => boolean;
	pace: () => string;
	hearing: () => boolean;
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
	let sound: Playing | null = null;
	let raised = false;
	let restUntil = 0;
	let asked = 0;

	// Where the sound is decides where the picture is.
	function follow({ where }: Playing) {
		const at = where();
		if (!at) {
			player.restart();
			return;
		}
		player.time = Math.min(to, Math.max(from, at.time));
		if (raised !== at.raised) {
			raised = at.raised;
			onChange();
		}
	}

	const player: Player = {
		time: still ? from / 12 : from,
		running: !still,
		run(on) {
			player.hush();
			if (on && player.time >= to) player.time = from;
			player.running = on;
			restUntil = 0;
			onChange();
		},
		restart() {
			player.time = from;
			player.run(!still);
		},
		seek(time) {
			player.run(false);
			player.time = time;
		},
		async hear(detector) {
			player.run(false);
			const mine = ++asked;
			const started = await play(detector, event.rate, event.before);
			// Something else was pressed while the sound was getting ready.
			if (mine !== asked) return started.stop();
			sound = started;
			onChange();
		},
		hush() {
			asked++;
			sound?.stop();
			sound = null;
			onChange();
		},
		hearing: () => sound !== null,
		pace() {
			if (sound) return `Real speed, ${raised ? 'raised in pitch' : 'as recorded'}`;
			return `${Math.round(slower / 5) * 5} times slower than real`;
		},
		advance(now, passed) {
			if (sound) {
				follow(sound);
				return true;
			}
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
