import '@fontsource-variable/schibsted-grotesk';
import './style.css';
import { loadEvent, momentAt } from './event.ts';
import { steer } from './view/camera.ts';
import { createLight } from './view/light.ts';
import { paintSky } from './view/sky.ts';
import { createStage } from './view/stage.ts';

// How many times slower than real the merger is shown.
const SLOWER = 80;

const story = document.getElementById('story')!;

async function start() {
	const event = await loadEvent('GW150914');
	const canvas = document.getElementById('view') as HTMLCanvasElement;
	const stage = createStage(canvas);
	const small = matchMedia('(pointer: coarse)').matches;
	const light = createLight(stage.gl, event, await paintSky(stage.gl, small ? 1536 : 2048, stage.deep));
	steer(canvas, () => {
		light.hold();
		return light.camera;
	}, () => {});

	const [from, to] = event.range;
	const length = to - from;
	function frame(now: number) {
		const part = (now / 1000 / SLOWER / length) % 1;
		stage.draw(light, { moment: momentAt(event, from + part * length), part });
		requestAnimationFrame(frame);
	}
	story.textContent = '';
	frame(performance.now());
	stage.tune();
	addEventListener('resize', stage.tune);
}

start().catch((error: Error) => {
	story.textContent = error.message;
});
