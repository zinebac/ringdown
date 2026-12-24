import type { MergerEvent } from '../event.ts';
import { SUN_SECONDS } from '../physics/constants.ts';
import backdropFrag from './backdrop.glsl?raw';
import type { Camera } from './camera.ts';
import dotFrag from './dot.frag?raw';
import dotVert from './dot.vert?raw';
import framing from './framing.glsl?raw';
import { placeHoles } from './holes.ts';
import { createProgram } from './program.ts';
import project from './project.glsl?raw';
import frag from './ripples.frag?raw';
import type { View } from './stage.ts';
import vert from './ripples.vert?raw';

const RINGS = 560;
const SPOKES = 288;
// Radius of the sheet, in total masses.
const REACH = 320;

function sheet(gl: WebGL2RenderingContext) {
	const points = new Float32Array((RINGS + 1) * (SPOKES + 1) * 2);
	const corners = new Uint32Array(RINGS * SPOKES * 6);
	let [p, c] = [0, 0];
	for (let ring = 0; ring <= RINGS; ring++) {
		for (let spoke = 0; spoke <= SPOKES; spoke++) {
			points[p++] = (ring / RINGS) * REACH;
			points[p++] = (spoke / SPOKES) * 2 * Math.PI;
			if (ring === RINGS || spoke === SPOKES) continue;
			const a = ring * (SPOKES + 1) + spoke;
			const b = a + SPOKES + 1;
			corners.set([a, b, a + 1, a + 1, b, b + 1], c);
			c += 6;
		}
	}
	const shape = gl.createVertexArray();
	gl.bindVertexArray(shape);
	gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
	gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW);
	gl.enableVertexAttribArray(0);
	gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
	gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
	gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, corners, gl.STATIC_DRAW);
	gl.bindVertexArray(null);
	return { shape, count: corners.length };
}

// The gravitational wave itself, spreading at the speed of light over the plane of the orbit.
export function createRipples(gl: WebGL2RenderingContext, event: MergerEvent, sky: WebGLTexture): View {
	const { orbit, mass1, mass2, redshift, fitted } = event;
	const surface = createProgram(gl, framing + frag, framing + project + vert);
	const backdrop = createProgram(gl, framing + backdropFrag);
	const dots = createProgram(gl, dotFrag, framing + project + dotVert);
	const { shape, count } = sheet(gl);
	const history = gl.createTexture();
	gl.bindTexture(gl.TEXTURE_2D, history);
	gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, orbit.moments.length, 1, 0, gl.RGBA, gl.FLOAT, new Float32Array(orbit.moments.flat()));
	for (const key of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, key, gl.NEAREST);
	const camera: Camera = { turn: 0.5, lift: 0.5, far: 250, target: [0, 0, 0], range: [50, 520] };
	let held = false;
	let last = camera;
	return {
		camera,
		hold() {
			if (!held) Object.assign(camera, last);
			return (held = true);
		},
		// Until the visitor takes over, starts low between the crests and rises over them.
		follow(_, part) {
			last = held ? camera : { ...camera, turn: 0.2 + 0.6 * part, lift: 0.17 + 0.4 * part * part, far: 165 + 90 * part };
			return last;
		},
		draw({ time, moment, aim }) {
			gl.activeTexture(gl.TEXTURE0);
			aim(backdrop);
			gl.uniform1i(backdrop.at('sky'), 0);
			gl.bindTexture(gl.TEXTURE_CUBE_MAP, sky);
			gl.drawArrays(gl.TRIANGLES, 0, 3);
			gl.enable(gl.DEPTH_TEST);
			// The sheet fades into the sky at its rim.
			gl.enable(gl.BLEND);
			gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
			aim(surface);
			gl.bindTexture(gl.TEXTURE_2D, history);
			gl.uniform1i(surface.at('orbit'), 0);
			gl.uniform1f(surface.at('reach'), REACH);
			gl.uniform1f(surface.at('now'), (time + orbit.before) * orbit.rate);
			gl.uniform1f(surface.at('delay'), (mass1 + mass2) * (1 + redshift) * fitted * SUN_SECONDS * orbit.rate);
			gl.bindVertexArray(shape);
			gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, 0);
			gl.disable(gl.BLEND);
			gl.disable(gl.DEPTH_TEST);
			gl.bindVertexArray(null);
			aim(dots);
			gl.uniform4fv(dots.at('holes[0]'), placeHoles(event, moment));
			gl.drawArrays(gl.POINTS, 0, 2);
		},
	};
}
