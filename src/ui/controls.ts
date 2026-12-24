import type { MergerEvent, Station } from '../event.ts';
import { steer } from '../view/camera.ts';
import type { CameraName, LightView } from '../view/light.ts';
import { byId } from './page.ts';
import type { Player } from './player.ts';
import type { Timeline } from './timeline.ts';

// Buttons that choose one of several things name it in an attribute, such as data-camera="film".
type Choice = 'camera' | 'graph' | 'station';
const buttons = (choice: Choice) => document.querySelectorAll<HTMLButtonElement>(`button[data-${choice}]`);

function press(choice: Choice, value: string): void {
	for (const button of buttons(choice)) button.ariaPressed = String(button.dataset[choice] === value);
}

function onChoice(choice: Choice, pick: (value: string) => void): void {
	for (const button of buttons(choice)) button.onclick = () => pick(button.dataset[choice]!);
}

export function showPlayer(player: Player): void {
	byId('play').ariaLabel = player.running ? 'Pause' : 'Play';
	byId('hear').textContent = player.hearing() ? 'Stop' : 'Hear it';
	byId('pace').textContent = player.pace();
}

interface Options {
	canvas: HTMLCanvasElement;
	event: MergerEvent;
	light: LightView;
	player: Player;
	timeline: Timeline;
	redraw: () => void;
	fail: (error: Error) => void;
}

export function createControls({ canvas, event, light, player, timeline, redraw, fail }: Options): void {
	// Starts with the detector that heard it best.
	let detector = event.detectors.reduce((a, b) => (a.snr > b.snr ? a : b));

	function listen(name: Station) {
		detector = event.detectors.find((one) => one.name === name)!;
		press('station', name);
		player.hush();
		timeline.show(detector);
	}

	byId('play').onclick = () => player.run(!player.running);
	byId('hear').onclick = () => {
		if (player.hearing()) player.hush();
		else player.hear(detector).catch(fail);
	};
	onChoice('station', (name) => listen(name as Station));
	onChoice('graph', (name) => {
		press('graph', name);
		timeline.tones = name === 'tones';
		redraw();
	});
	onChoice('camera', (name) => {
		press('camera', name);
		light.film(name as CameraName);
		redraw();
	});
	steer(canvas, () => {
		if (light.hold()) press('camera', '');
		return light.camera;
	}, redraw);

	listen(detector.name);
}
