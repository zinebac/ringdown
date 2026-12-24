import '@fontsource-variable/schibsted-grotesk';
import './style.css';
import backdrop from './view/backdrop.glsl?raw';
import { steer } from './view/camera.ts';
import framing from './view/framing.glsl?raw';
import { createProgram } from './view/program.ts';
import { paintSky } from './view/sky.ts';
import { createStage, type View } from './view/stage.ts';

const story = document.getElementById('story')!;

async function start() {
	const canvas = document.getElementById('view') as HTMLCanvasElement;
	const stage = createStage(canvas);
	const { gl, deep } = stage;
	const small = matchMedia('(pointer: coarse)').matches;
	const sky = await paintSky(gl, small ? 1536 : 2048, deep);
	const program = createProgram(gl, framing + backdrop);
	const view: View = {
		camera: { turn: 0.5, lift: 0.3, far: 27, target: [0, 0, 0], range: [12, 40] },
		draw({ aim }) {
			aim(program);
			gl.uniform1i(program.at('sky'), 0);
			gl.activeTexture(gl.TEXTURE0);
			gl.bindTexture(gl.TEXTURE_CUBE_MAP, sky);
			gl.drawArrays(gl.TRIANGLES, 0, 3);
		},
	};
	const redraw = () => stage.draw(view);
	steer(canvas, () => view.camera, redraw);
	addEventListener('resize', redraw);
	story.textContent = '';
	redraw();
	stage.tune();
}

start().catch((error: Error) => {
	story.textContent = error.message;
});
