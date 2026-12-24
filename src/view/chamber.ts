import type { Camera } from './camera.ts';
import source from './chamber.glsl?raw';
import framing from './framing.glsl?raw';
import { fetchPicture, loadPicture } from './picture.ts';
import { createProgram } from './program.ts';
import type { View } from './stage.ts';

// As rendered by scripts/chamber/render.py: places of the mirror, and the part of the room that moves.
const STEPS = 17;
const PART = [0.325, 0.1, 0.465, 0.67];

async function loadSwing(gl: WebGL2RenderingContext, folder: string, widest: number): Promise<WebGLTexture> {
	const names = Array.from({ length: STEPS }, (_, i) => `${folder}swing-${String(i).padStart(2, '0')}.jpg`);
	const pictures = await Promise.all(names.map((name) => fetchPicture(name, widest)));
	const texture = gl.createTexture();
	const kind = gl.TEXTURE_2D_ARRAY;
	gl.activeTexture(gl.TEXTURE0);
	gl.bindTexture(kind, texture);
	gl.texStorage3D(kind, 1, gl.SRGB8_ALPHA8, pictures[0].width, pictures[0].height, STEPS);
	pictures.forEach((picture, i) => {
		gl.texSubImage3D(kind, 0, 0, 0, i, picture.width, picture.height, 1, gl.RGBA, gl.UNSIGNED_BYTE, picture);
		picture.close();
	});
	gl.texParameteri(kind, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
	gl.texParameteri(kind, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
	gl.texParameteri(kind, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
	return texture;
}

// Inside a detector, beside the mirror that hangs at the end of one arm. The recording moves it.
export async function createChamber(gl: WebGL2RenderingContext, small: boolean): Promise<View> {
	const folder = `${import.meta.env.BASE_URL}chamber/`;
	const [room, swing] = await Promise.all([
		loadPicture(gl, `${folder}room.jpg`, small ? 4096 : Infinity),
		loadSwing(gl, folder, small ? 573 : Infinity),
	]);
	const program = createProgram(gl, framing + source);
	const tall = innerWidth < innerHeight;
	const camera: Camera = { turn: tall ? 0.6 : 0.42, lift: tall ? -0.06 : 0.1, far: 11, target: [0, 0, 0], range: [4.5, 14], inside: true };
	let held = false;
	return {
		camera,
		hold: () => (held = true),
		// Until the visitor looks around, the view drifts slowly along the beam.
		follow: (_, part) => (held ? camera : { ...camera, turn: camera.turn - 0.14 * part, far: camera.far - 1.2 * part }),
		draw({ recorded, aim }) {
			aim(program);
			gl.uniform1f(program.at('closer'), 11.5 / camera.far);
			gl.uniform1i(program.at('room'), 0);
			gl.uniform1i(program.at('swing'), 1);
			gl.uniform4fv(program.at('part'), PART);
			gl.uniform1f(program.at('at'), Math.min(1, Math.max(0, recorded * 0.5 + 0.5)) * (STEPS - 1));
			gl.activeTexture(gl.TEXTURE1);
			gl.bindTexture(gl.TEXTURE_2D_ARRAY, swing);
			gl.activeTexture(gl.TEXTURE0);
			gl.bindTexture(gl.TEXTURE_2D, room);
			gl.drawArrays(gl.TRIANGLES, 0, 3);
		},
	};
}
