import type { MergerEvent } from '../event.ts';
import type { Camera } from './camera.ts';
import framing from './framing.glsl?raw';
import { placeHoles } from './holes.ts';
import lens from './lens.glsl?raw';
import { createProgram } from './program.ts';
import type { View } from './stage.ts';

export interface LightView extends View {
	// Gives the camera to the visitor.
	hold: () => void;
}

// The two holes bending the starlight behind them.
export function createLight(gl: WebGL2RenderingContext, event: MergerEvent, sky: WebGLTexture): LightView {
	const program = createProgram(gl, framing + lens);
	const camera: Camera = { turn: 0.5, lift: 0.3, far: 27, target: [0, 0, 0], range: [12, 40] };
	let held = false;
	let last = camera;
	return {
		camera,
		// The visitor takes over from where the film camera is.
		hold() {
			if (!held) Object.assign(camera, { turn: last.turn, lift: last.lift, far: last.far });
			held = true;
		},
		// One slow move around the pair, that closes in as they fall together and then draws back.
		follow(moment, part) {
			if (held) return camera;
			const away = Math.max(0, part - 0.8) / 0.2;
			const far = 19 + moment.distance * 0.75 + 6 * away * away * (3 - 2 * away);
			return (last = { ...camera, turn: 0.72 - 0.42 * part, lift: 0.13 + 0.16 * part, far });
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
}
