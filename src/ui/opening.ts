import type { Entry } from '../catalog.ts';
import type { Detector, MergerEvent } from '../event.ts';
import { yearsAgo } from '../physics/age.ts';
import { byId } from './page.ts';
import type { Player } from './player.ts';
import type { Quiet } from './quiet.ts';
import { audio } from './sound.ts';

const DIP_MS = 700;
const READ_MS = 3200;

// The first words: what happened, when, and when it reached us.
export function announce({ pair, date }: Entry, { redshift }: MergerEvent): string {
	const age = yearsAgo(redshift);
	const ago = age < 1 ? `${Math.round(age * 10) * 100} million` : `${age.toFixed(1)} billion`;
	return `About ${ago} years ago, ${pair ? 'a black hole and an unknown object' : 'two black holes'} collided. On ${date}, the wave reached Earth.`;
}

// Whoever picked this merger inside the site has seen the opening already. Reloading shows it again.
export function isArrival(): boolean {
	const [entry] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
	return entry?.type === 'reload' || !document.referrer.startsWith(location.origin);
}

interface Options {
	event: MergerEvent;
	player: Player;
	quiet: Quiet;
	detector: () => Detector;
	redraw: () => void;
}

export interface Opening {
	// Replaces the sentence about this moment.
	caption: string | null;
	show: () => void;
	leave: () => void;
}

// Black, the two holes and one sentence; then the film; then the recording itself; then the controls.
export function createOpening({ event, player, quiet, detector, redraw }: Options): Opening {
	const { body } = document;
	const screen = byId('opening');
	const [header, footer] = ['header', 'footer'].map((name) => document.querySelector<HTMLElement>(name)!);
	let step = 0;

	const dark = (on: boolean) => body.toggleAttribute('data-dark', on);
	function scene(name: 'opening' | 'film' | 'echo' | '') {
		body.dataset.scene = name;
		screen.inert = name !== 'opening';
		header.inert = footer.inert = name === 'opening';
	}
	// Says whether to go on: something else may be chosen in the meantime.
	async function pause(ms: number): Promise<boolean> {
		const mine = ++step;
		await new Promise((done) => setTimeout(done, ms));
		return mine === step;
	}

	async function watch(sounded: boolean) {
		scene('film');
		quiet.hide();
		dark(true);
		// Browsers allow sound only from within the click.
		if (sounded) audio().catch(opening.leave);
		if (!(await pause(DIP_MS))) return;
		player.tempo = 1;
		dark(false);
		if (!(await player.film(sounded))) return;
		if (sounded) await echo();
		opening.leave();
	}

	async function echo() {
		scene('echo');
		player.seek(event.range[0]);
		quiet.hide();
		dark(true);
		opening.caption = 'Now the recording itself, at its real speed. Then again, higher, for small speakers.';
		redraw();
		if (await pause(READ_MS)) await player.hear(detector());
	}

	const opening: Opening = {
		caption: null,
		show() {
			scene('opening');
			player.tempo = 0.2;
			dark(false);
		},
		leave() {
			dark(false);
			if (!body.dataset.scene) return;
			step++;
			player.tempo = 1;
			opening.caption = null;
			scene('');
			quiet.wake(6000);
			redraw();
		},
	};

	byId('watch').onclick = () => watch(true).catch(opening.leave);
	byId('mute').onclick = () => watch(false);
	byId('skip').onclick = opening.leave;
	addEventListener('keydown', ({ key }) => {
		if (key === 'Escape' && !document.querySelector('dialog[open]')) opening.leave();
	});
	// Using the controls ends the film.
	footer.querySelector('.deck')!.addEventListener('click', opening.leave, true);
	byId('timeline').addEventListener('pointerdown', opening.leave, true);
	byId('timeline').addEventListener('keydown', ({ key }) => key !== 'Tab' && opening.leave(), true);
	header.querySelector('.looks')!.addEventListener('click', () => body.dataset.scene === 'echo' && opening.leave(), true);
	return opening;
}
