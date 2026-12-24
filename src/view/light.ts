import type { MergerEvent } from '../event.ts';
import type { Camera, Vector } from './camera.ts';
import { placeHoles } from './holes.ts';
import framing from './framing.glsl?raw';
import lens from './lens.glsl?raw';
import { createProgram } from './program.ts';
import type { View } from './stage.ts';

// Where each camera starts. The film camera moves by itself.
const SHOTS = {
	ride: { turn: 0.9, lift: 0.16, far: 27 },
	above: { turn: 0, lift: 1.5, far: 32 },
	edge: { turn: 0.5, lift: 0.015, far: 27 },
};

export type CameraName = 'film' | keyof typeof SHOTS;

export interface LightView extends View {
	// Gives the camera to the visitor. Says whether a planned move ended.
	hold: () => boolean;
	film: (name: CameraName) => void;
}

// The two holes bending the starlight behind them.
export function createLight(gl: WebGL2RenderingContext, event: MergerEvent, sky: WebGLTexture): LightView {
	const program = createProgram(gl, framing + lens);
	const camera: Camera = { turn: 0.5, lift: 0.3, far: 27, target: [0, 0, 0], range: [12, 40] };
	let shot: CameraName | null = 'film';
	let last = camera;
	const view: LightView = {
		camera,
		film(name) {
			shot = name;
			if (name !== 'film') Object.assign(camera, SHOTS[name]);
		},
		// The visitor takes over from where the film camera is. Riding along, they only look around.
		hold() {
			if (shot === 'ride') return false;
			if (shot === 'film') Object.assign(camera, { turn: last.turn, lift: last.lift, far: last.far });
			shot = null;
			return true;
		},
		follow(moment, part) {
			// One slow move around the pair, that closes in as they fall together and then draws back.
			if (shot === 'film') {
				const away = Math.max(0, part - 0.8) / 0.2;
				const far = 19 + moment.distance * 0.75 + 6 * away * away * (3 - 2 * away);
				return (last = { ...camera, turn: 0.72 - 0.42 * part, lift: 0.13 + 0.16 * part, far });
			}
			if (shot !== 'ride') return camera;
			// Riding along, the camera turns with the holes, beside the heavier one, and looks across at the other.
			const [x, , z, , x2, , z2] = placeHoles(event, moment);
			const target: Vector = [x * 0.4 + x2 * 0.6, 0, z * 0.4 + z2 * 0.6];
			return { ...camera, target, turn: camera.turn + moment.phase + Math.PI / 2, far: moment.distance * 0.6 + camera.far * 0.37 };
		},
		draw({ moment, aim }) {
			aim(program);
			gl.uniform1i(program.at('sky'), 0);
			gl.activeTexture(gl.TEXTURE0);
			gl.bindTexture(gl.TEXTURE_CUBE_MAP, sky);
			gl.uniform4fv(program.at('holes[0]'), placeHoles(event, moment));
			gl.drawArrays(gl.TRIANGLES, 0, 3);
		},
	};
	return view;
}
