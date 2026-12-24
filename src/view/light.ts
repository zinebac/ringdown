import type { MergerEvent } from '../event.ts';
import type { Camera, Vector } from './camera.ts';
import { SUN_SECONDS } from '../physics/constants.ts';
import { placeHoles } from './holes.ts';
import framing from './framing.glsl?raw';
import gas from './gas.glsl?raw';
import { makeGrain } from './grain.ts';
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
	gas: boolean;
	film: (name: CameraName) => void;
}

// The two holes bending the starlight behind them.
export function createLight(gl: WebGL2RenderingContext, event: MergerEvent, sky: WebGLTexture): LightView {
	const program = createProgram(gl, framing + gas + lens);
	const grain = gl.createTexture();
	gl.activeTexture(gl.TEXTURE0);
	gl.bindTexture(gl.TEXTURE_2D, grain);
	gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 512, 512, 0, gl.RED, gl.UNSIGNED_BYTE, makeGrain(512));
	gl.generateMipmap(gl.TEXTURE_2D);
	const longest = (event.mass1 + event.mass2) * (1 + event.redshift) * event.fitted * SUN_SECONDS;
	const camera: Camera = { turn: 0.5, lift: 0.3, far: 27, target: [0, 0, 0], range: [12, 40] };
	let shot: CameraName | null = 'film';
	let last = camera;
	const view: LightView = {
		camera,
		gas: true,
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
		draw({ time, moment, aim }) {
			aim(program);
			gl.uniform1i(program.at('sky'), 0);
			gl.activeTexture(gl.TEXTURE0);
			gl.bindTexture(gl.TEXTURE_CUBE_MAP, sky);
			gl.activeTexture(gl.TEXTURE1);
			gl.bindTexture(gl.TEXTURE_2D, grain);
			gl.uniform1i(program.at('grain'), 1);
			gl.uniform1f(program.at('gas'), view.gas ? 1 : 0);
			gl.uniform1f(program.at('clock'), (time - event.range[0]) / longest);
			gl.uniform1f(program.at('apart'), moment.distance);
			gl.uniform2f(program.at('rushing'), moment.merged ? 0 : moment.speed, moment.phase);
			gl.uniform4fv(program.at('holes[0]'), placeHoles(event, moment));
			gl.drawArrays(gl.TRIANGLES, 0, 3);
		},
	};
	return view;
}
