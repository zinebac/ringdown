import type { Detector, MergerEvent } from '../event.ts';
import { playScore } from './score.ts';
import { play, type Playing } from './sound.ts';

// GW150914 takes 0.42 s and is shown 80 times slower. Every merger is slowed to take as long.
const SHOWN_S = 0.42 * 80;
const REST_MS = 2200;

export interface Player {
	time: number;
	running: boolean;
	// 1 is the usual speed.
	tempo: number;
	run: (on: boolean) => void;
	// Runs from the start, or rests there where the visitor prefers a still picture.
	restart: () => void;
	seek: (time: number) => void;
	// Both say whether they came to their end, instead of making way for something else.
	hear: (detector: Detector) => Promise<boolean>;
	film: (sounded: boolean) => Promise<boolean>;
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
	// Tells whoever waits for the sound or the film how it ended.
	let settle: ((ended: boolean) => void) | null = null;

	function finish(ended: boolean) {
		settle?.(ended);
		settle = null;
	}

	async function begin(make?: () => Promise<Playing>): Promise<boolean> {
		const mine = ++asked;
		const started = await make?.();
		// Something else was pressed while the sound was getting ready.
		if (mine !== asked) {
			started?.stop();
			return false;
		}
		sound = started ?? null;
		onChange();
		return new Promise((resolve) => {
			settle = resolve;
		});
	}

	// Where the sound is decides where the picture is.
	function follow({ where }: Playing) {
		const at = where();
		if (!at) {
			finish(true);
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
		tempo: 1,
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
		hear(detector) {
			player.run(false);
			return begin(() => play(detector, event.rate, event.before));
		},
		film(sounded) {
			player.time = from;
			player.run(true);
			return begin(sounded ? () => playScore(event, slower) : undefined);
		},
		hush() {
			asked++;
			sound?.stop();
			sound = null;
			finish(false);
			onChange();
		},
		hearing: () => sound !== null,
		pace() {
			if (sound && !sound.slowed) return `Real speed, ${raised ? 'raised in pitch' : 'as recorded'}`;
			const slowed = `${Math.round(slower / 5) * 5} times slower than real`;
			return sound ? `${slowed}, heard as the predicted wave` : slowed;
		},
		advance(now, passed) {
			if (sound) {
				follow(sound);
				return true;
			}
			if (!player.running) return false;
			if (player.time < to) {
				player.time = Math.min(to, player.time + (passed / 1000 / slower) * player.tempo);
				if (player.time === to) restUntil = now + REST_MS;
				return true;
			}
			if (now < restUntil) return false;
			if (settle) {
				finish(true);
				player.restart();
				return true;
			}
			player.time = from;
			onRepeat();
			return true;
		},
	};
	return player;
}
