import type { Detector, MergerEvent, Station } from '../event.ts';
import { steer } from '../view/camera.ts';
import type { CameraName } from '../view/light.ts';
import type { Stage, View } from '../view/stage.ts';
import type { ViewName, Views } from '../view/views.ts';
import { byId } from './page.ts';
import type { Player } from './player.ts';
import { LABELS, NOTES } from './story.ts';
import type { Timeline } from './timeline.ts';

// Buttons that choose one of several things name it in an attribute, such as data-view="light".
type Choice = 'view' | 'camera' | 'graph' | 'station';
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

export interface Controls {
	// What is on screen, and the one loaded for it.
	name: ViewName;
	view: View;
	detector: Detector;
}

interface Options {
	canvas: HTMLCanvasElement;
	event: MergerEvent;
	stage: Stage;
	views: Views;
	player: Player;
	timeline: Timeline;
	redraw: () => void;
	fail: (error: Error) => void;
}

export function createControls({ canvas, event, stage, views, player, timeline, redraw, fail }: Options): Controls {
	const { light } = views;
	const controls: Controls = {
		name: 'light',
		view: light,
		// Starts with the detector that heard it best.
		detector: event.detectors.reduce((a, b) => (a.snr > b.snr ? a : b)),
	};

	function showNote() {
		byId('note').hidden = controls.name === 'light' && !light.gas;
		byId('note').textContent = NOTES[controls.name];
	}

	async function open(name: ViewName) {
		controls.name = name;
		press('view', name);
		byId('cameras').hidden = byId('gas').hidden = name !== 'light';
		showNote();
		canvas.ariaLabel = `${LABELS[name]}. Arrow keys look around, plus and minus move closer or away.`;
		const view = await views.load(name);
		// Another one may have been chosen while this one loaded.
		if (controls.name !== name) return;
		controls.view = view;
		redraw();
	}

	function listen(name: Station) {
		controls.detector = event.detectors.find((detector) => detector.name === name)!;
		press('station', name);
		player.hush();
		timeline.show(controls.detector);
	}

	byId('play').onclick = () => player.run(!player.running);
	byId('hear').onclick = () => {
		if (player.hearing()) player.hush();
		else player.hear(controls.detector).catch(fail);
	};
	byId('gas').onclick = () => {
		light.gas = !light.gas;
		byId('gas').ariaPressed = String(light.gas);
		showNote();
		redraw();
	};
	byId('text').onclick = () => {
		stage.text = !stage.text;
		byId('text').ariaPressed = String(stage.text);
		redraw();
	};
	onChoice('view', (name) => open(name as ViewName).catch(fail));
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
		const { view } = controls;
		if (view.hold?.() && view === light) press('camera', '');
		return view.camera;
	}, redraw);

	listen(controls.detector.name);
	open('light').catch(fail);
	return controls;
}
